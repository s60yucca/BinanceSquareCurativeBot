// ─── Shared Types ────────────────────────────────────────────────

/** Tone options for LLM rewriting */
export type LLMTone =
    | 'Analytical'
    | 'FOMO'
    | 'Educational'
    | 'Bullish'
    | 'Bearish'
    | 'Neutral';

/** Raw scraped post from Binance Square */
export interface ScrapedPost {
    id: string;
    text: string;
    author: string;
    timestamp: number;
}

/** Request sent to the Go backend */
export interface RewriteRequest {
    text: string;
    tone: LLMTone;
}

/** Structured response from the Go backend */
export interface RewriteResponse {
    coin: string;
    body: string;
    tags: string[];
}

/** Log entry displayed in the popup */
export interface LogEntry {
    id: string;
    timestamp: number;
    type: 'info' | 'success' | 'error' | 'warning';
    message: string;
}

// ─── Message Types (Extension Internal) ──────────────────────────

export type MessageType =
    | 'SCRAPED_POST'
    | 'PUBLISH_POST'
    | 'START_SCRAPING'
    | 'STOP_SCRAPING'
    | 'LOG_EVENT'
    | 'GET_STATE'
    | 'STATE_UPDATE';

export interface ExtensionMessage<T = unknown> {
    type: MessageType;
    payload: T;
}

/** State shared between popup and background */
export interface AppState {
    isRunning: boolean;
    tone: LLMTone;
    logs: LogEntry[];
    postsProcessed: number;
    postsPublished: number;
}
