// ─── Scraper Content Script ──────────────────────────────────────
// Injected into Binance Square pages to extract trending post text.

import { FEED_CONTAINER, POST_CARD, POST_TEXT, POST_AUTHOR } from './utils/selectors';
import { uid, sleep, randomBetween, waitForElement } from './utils/typing';
import type { ScrapedPost, ExtensionMessage } from '../shared/types';
import { SCRAPE_INTERVAL } from '../shared/config';

/** Track already-scraped post IDs to avoid duplicates */
const scrapedIds = new Set<string>();

/**
 * Extract posts from the visible feed DOM.
 * Uses multiple fallback selectors in case Binance changes class names.
 */
function extractPostsFromDOM(): ScrapedPost[] {
    const posts: ScrapedPost[] = [];

    // Try to find post cards in the feed
    const cards = document.querySelectorAll(POST_CARD);

    for (const card of cards) {
        // Extract text content
        const textEl = card.querySelector(POST_TEXT);
        const text = textEl?.textContent?.trim();
        if (!text || text.length < 20) continue; // Skip very short posts

        // Extract author
        const authorEl = card.querySelector(POST_AUTHOR);
        const author = authorEl?.textContent?.trim() ?? 'Unknown';

        // Generate a pseudo-ID from content hash to deduplicate
        const pseudoId = simpleHash(text.slice(0, 100));

        if (scrapedIds.has(pseudoId)) continue;
        scrapedIds.add(pseudoId);

        posts.push({
            id: pseudoId,
            text,
            author,
            timestamp: Date.now(),
        });
    }

    return posts;
}

/** Simple string hash for deduplication */
function simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32-bit integer
    }
    return `post_${hash.toString(36)}`;
}

/**
 * Scroll down to load more posts, then scrape.
 */
async function scrollAndScrape(): Promise<ScrapedPost[]> {
    // Smooth scroll to trigger lazy loading
    window.scrollBy({ top: 300, behavior: 'smooth' });
    await sleep(randomBetween(800, 1500));

    return extractPostsFromDOM();
}

/**
 * Listen for START/STOP commands from the background worker.
 */
let scrapeTimer: ReturnType<typeof setInterval> | null = null;

chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse) => {
        if (message.type === 'START_SCRAPING') {
            console.log('[Curator:Scraper] Starting scrape loop...');

            // Immediate first scrape
            runScrape();

            // Set up periodic scraping
            scrapeTimer = setInterval(runScrape, SCRAPE_INTERVAL);
            sendResponse({ success: true });
        }

        if (message.type === 'STOP_SCRAPING') {
            console.log('[Curator:Scraper] Stopping scrape loop.');
            if (scrapeTimer) {
                clearInterval(scrapeTimer);
                scrapeTimer = null;
            }
            sendResponse({ success: true });
        }

        return true; // Keeps the message channel open for async
    },
);

/**
 * Run a single scrape pass and send results to the background worker.
 */
async function runScrape(): Promise<void> {
    try {
        const posts = await scrollAndScrape();

        if (posts.length === 0) {
            console.log('[Curator:Scraper] No new posts found.');
            return;
        }

        console.log(`[Curator:Scraper] Found ${posts.length} new post(s).`);

        // Send each post to the background worker for processing
        for (const post of posts) {
            chrome.runtime.sendMessage({
                type: 'SCRAPED_POST',
                payload: post,
            } as ExtensionMessage<ScrapedPost>);

            // Stagger messages
            await sleep(randomBetween(200, 500));
        }
    } catch (err) {
        console.error('[Curator:Scraper] Error during scrape:', err);
        chrome.runtime.sendMessage({
            type: 'LOG_EVENT',
            payload: {
                id: uid(),
                timestamp: Date.now(),
                type: 'error',
                message: `Scraper error: ${(err as Error).message}`,
            },
        });
    }
}

// Announce readiness
console.log('[Curator:Scraper] Content script loaded on Binance Square.');
