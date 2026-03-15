// ─── Publisher Content Script ────────────────────────────────────
// Receives rewritten posts from the background worker and publishes
// them to Binance Square with human-like typing simulation.

import {
    EDITOR_SELECTOR,
    POST_BUTTON_SELECTOR,
    COIN_DROPDOWN_SELECTOR,
    TAG_DROPDOWN_SELECTOR,
    CREATE_POST_BUTTON,
} from './utils/selectors';
import {
    sleep,
    randomBetween,
    uid,
    waitForElement,
    typeChar,
    typeText,
    selectFromPicker,
    simulateMouseMoveTo,
} from './utils/typing';
import { PRE_POST_DELAY_MIN, PRE_POST_DELAY_MAX } from '../shared/config';
import type { RewriteResponse, ExtensionMessage, LogEntry } from '../shared/types';

/**
 * Queue of posts waiting to be published.
 * Processed one at a time to avoid detection.
 */
const publishQueue: RewriteResponse[] = [];
let isPublishing = false;

/**
 * Listen for PUBLISH_POST commands from the background worker.
 */
chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse) => {
        if (message.type === 'PUBLISH_POST') {
            const data = message.payload as RewriteResponse;
            console.log('[Curator:Publisher] Queued post for publishing:', data.coin);
            publishQueue.push(data);
            processQueue();
            sendResponse({ success: true });
        }
        return true;
    },
);

/**
 * Process the publish queue sequentially.
 */
async function processQueue(): Promise<void> {
    if (isPublishing || publishQueue.length === 0) return;

    isPublishing = true;

    while (publishQueue.length > 0) {
        const post = publishQueue.shift()!;
        try {
            await publishPost(post);
            sendLog('success', `Published post about $${post.coin}`);
        } catch (err) {
            sendLog('error', `Failed to publish: ${(err as Error).message}`);
        }

        // Wait between posts to avoid rate limiting
        if (publishQueue.length > 0) {
            const cooldown = randomBetween(15000, 30000);
            sendLog('info', `Cooling down for ${Math.round(cooldown / 1000)}s...`);
            await sleep(cooldown);
        }
    }

    isPublishing = false;
}

/**
 * Full publishing flow:
 * 1. Open editor (if needed)
 * 2. Insert $COIN at the beginning
 * 3. Type the post body
 * 4. Insert #TAGs at the end
 * 5. Click Publish
 */
async function publishPost(data: RewriteResponse): Promise<void> {
    // Step 0: Try to open the "Create Post" dialog if editor isn't visible
    let editor = document.querySelector(EDITOR_SELECTOR) as HTMLElement | null;

    if (!editor) {
        const createBtn = document.querySelector(CREATE_POST_BUTTON) as HTMLElement | null;
        if (createBtn) {
            simulateMouseMoveTo(createBtn);
            await sleep(randomBetween(200, 400));
            createBtn.click();
            sendLog('info', 'Clicked "Create Post" button');
            await sleep(randomBetween(800, 1500));
        }

        editor = await waitForElement(EDITOR_SELECTOR, 5000) as HTMLElement | null;
        if (!editor) {
            throw new Error('Could not find post editor');
        }
    }

    // Simulate mouse movement to the editor
    simulateMouseMoveTo(editor);
    await sleep(randomBetween(200, 400));

    // Focus with a slight delay
    editor.focus();
    await sleep(randomBetween(300, 600));

    // Step 1: Insert $COIN at the beginning
    sendLog('info', `Typing $${data.coin}...`);
    await selectFromPicker(editor, '$', data.coin, COIN_DROPDOWN_SELECTOR);
    await typeChar(editor, ' ');
    await sleep(randomBetween(200, 500));

    // Step 2: Type the post body
    sendLog('info', 'Typing post body...');
    await typeText(editor, data.body);
    await sleep(randomBetween(300, 800));

    // Step 3: Add newlines before tags
    await typeChar(editor, '\n');
    await typeChar(editor, '\n');
    await sleep(randomBetween(200, 400));

    // Step 4: Insert #TAGs one by one
    if (data.tags && data.tags.length > 0) {
        sendLog('info', `Adding ${data.tags.length} hashtag(s)...`);
        for (const tag of data.tags) {
            await selectFromPicker(editor, '#', tag, TAG_DROPDOWN_SELECTOR);
            await typeChar(editor, ' ');
            await sleep(randomBetween(200, 500));
        }
    }

    // Step 5: Pre-post delay
    const preDelay = randomBetween(PRE_POST_DELAY_MIN, PRE_POST_DELAY_MAX);
    sendLog('info', `Waiting ${Math.round(preDelay / 1000)}s before posting...`);
    await sleep(preDelay);

    // Step 6: Click the "Post" button
    const postBtn = document.querySelector(POST_BUTTON_SELECTOR) as HTMLElement | null;
    if (!postBtn) {
        throw new Error('Could not find the Post/Publish button');
    }

    simulateMouseMoveTo(postBtn);
    await sleep(randomBetween(100, 300));
    postBtn.click();

    sendLog('success', `Post published for $${data.coin}!`);
    await sleep(randomBetween(1000, 2000));
}

/**
 * Send a log event to the background worker.
 */
function sendLog(type: LogEntry['type'], message: string): void {
    console.log(`[Curator:Publisher] [${type}] ${message}`);
    chrome.runtime.sendMessage({
        type: 'LOG_EVENT',
        payload: {
            id: uid(),
            timestamp: Date.now(),
            type,
            message,
        },
    } as ExtensionMessage<LogEntry>);
}

// Announce readiness
console.log('[Curator:Publisher] Content script loaded on Binance Square.');
