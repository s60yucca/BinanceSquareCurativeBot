// ─── Background Service Worker ───────────────────────────────────
// Orchestrates communication between scraper, publisher, and the
// Go backend. Also manages extension state and popup messaging.

import { REWRITE_ENDPOINT, MAX_LOG_ENTRIES } from '../shared/config';
import type {
    AppState,
    ExtensionMessage,
    LLMTone,
    LogEntry,
    ScrapedPost,
    RewriteRequest,
    RewriteResponse,
} from '../shared/types';

// ─── State Management ────────────────────────────────────────────

const state: AppState = {
    isRunning: false,
    tone: 'Analytical',
    logs: [],
    postsProcessed: 0,
    postsPublished: 0,
};

function addLog(entry: LogEntry): void {
    state.logs.unshift(entry);
    if (state.logs.length > MAX_LOG_ENTRIES) {
        state.logs = state.logs.slice(0, MAX_LOG_ENTRIES);
    }

    // Broadcast state update to popup
    broadcastState();
}

function broadcastState(): void {
    chrome.runtime.sendMessage({
        type: 'STATE_UPDATE',
        payload: state,
    } as ExtensionMessage<AppState>).catch(() => {
        // Popup might not be open — that's fine
    });
}

function createLogEntry(
    type: LogEntry['type'],
    message: string,
): LogEntry {
    return {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        timestamp: Date.now(),
        type,
        message,
    };
}

// ─── API Communication ───────────────────────────────────────────

/**
 * Send raw scraped text to the Go backend for LLM rewriting.
 */
async function rewriteWithLLM(
    text: string,
    tone: LLMTone,
): Promise<RewriteResponse> {
    const body: RewriteRequest = { text, tone };

    const response = await fetch(REWRITE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Backend error (${response.status}): ${errText}`);
    }

    return (await response.json()) as RewriteResponse;
}

// ─── Processing Pipeline ─────────────────────────────────────────

/**
 * Process a scraped post: send to LLM → forward rewritten content to publisher.
 */
async function processScrappedPost(post: ScrapedPost): Promise<void> {
    addLog(createLogEntry('info', `Processing post by ${post.author} (${post.text.slice(0, 50)}...)`));

    try {
        // Step 1: Rewrite via Go backend
        const rewritten = await rewriteWithLLM(post.text, state.tone);
        state.postsProcessed++;
        addLog(
            createLogEntry(
                'success',
                `Rewritten for $${rewritten.coin} with ${rewritten.tags.length} tags`,
            ),
        );

        // Step 2: Send to the publisher content script
        const tabs = await chrome.tabs.query({
            active: true,
            url: 'https://www.binance.com/en/square/*',
        });

        if (tabs.length === 0) {
            addLog(createLogEntry('warning', 'No active Binance Square tab found'));
            return;
        }

        await chrome.tabs.sendMessage(tabs[0].id!, {
            type: 'PUBLISH_POST',
            payload: rewritten,
        } as ExtensionMessage<RewriteResponse>);

        state.postsPublished++;
        addLog(createLogEntry('success', `Sent to publisher: $${rewritten.coin}`));
    } catch (err) {
        addLog(
            createLogEntry('error', `Processing failed: ${(err as Error).message}`),
        );
    }

    broadcastState();
}

// ─── Message Listener ────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, sender, sendResponse) => {
        switch (message.type) {
            case 'SCRAPED_POST': {
                if (!state.isRunning) break;
                const post = message.payload as ScrapedPost;
                processScrappedPost(post);
                sendResponse({ received: true });
                break;
            }

            case 'LOG_EVENT': {
                const logEntry = message.payload as LogEntry;
                addLog(logEntry);
                sendResponse({ received: true });
                break;
            }

            case 'START_SCRAPING': {
                state.isRunning = true;
                const tone = (message.payload as { tone?: LLMTone })?.tone;
                if (tone) state.tone = tone;

                addLog(createLogEntry('info', `Started with tone: ${state.tone}`));

                // Forward start command to scraper content scripts in all matching tabs
                chrome.tabs.query({ url: 'https://www.binance.com/en/square/*' }, (tabs) => {
                    for (const tab of tabs) {
                        if (tab.id) {
                            chrome.tabs.sendMessage(tab.id, {
                                type: 'START_SCRAPING',
                            } as ExtensionMessage);
                        }
                    }
                });

                broadcastState();
                sendResponse({ success: true });
                break;
            }

            case 'STOP_SCRAPING': {
                state.isRunning = false;
                addLog(createLogEntry('info', 'Stopped'));

                // Forward stop command to all matching tabs
                chrome.tabs.query({ url: 'https://www.binance.com/en/square/*' }, (tabs) => {
                    for (const tab of tabs) {
                        if (tab.id) {
                            chrome.tabs.sendMessage(tab.id, {
                                type: 'STOP_SCRAPING',
                            } as ExtensionMessage);
                        }
                    }
                });

                broadcastState();
                sendResponse({ success: true });
                break;
            }

            case 'GET_STATE': {
                sendResponse(state);
                break;
            }

            default:
                break;
        }

        return true; // Keep message channel open for async responses
    },
);

// ─── Startup ─────────────────────────────────────────────────────

console.log('[Curator:Background] Service worker initialized.');
addLog(createLogEntry('info', 'Extension loaded. Ready to curate.'));
