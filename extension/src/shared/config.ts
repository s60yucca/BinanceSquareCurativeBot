// ─── Extension Configuration ─────────────────────────────────────

/** Go backend base URL */
export const API_BASE_URL = 'http://localhost:8080';

/** Rewrite endpoint */
export const REWRITE_ENDPOINT = `${API_BASE_URL}/api/v1/rewrite`;

/** Typing simulation delays (ms) */
export const TYPING_DELAY_MIN = 50;
export const TYPING_DELAY_MAX = 150;

/** Thinking pause — inserted every N characters */
export const THINKING_PAUSE_INTERVAL_MIN = 15;
export const THINKING_PAUSE_INTERVAL_MAX = 25;
export const THINKING_PAUSE_DURATION_MIN = 300;
export const THINKING_PAUSE_DURATION_MAX = 800;

/** Delay before clicking the "Post" button */
export const PRE_POST_DELAY_MIN = 2000;
export const PRE_POST_DELAY_MAX = 5000;

/** Picker dropdown wait timeout */
export const PICKER_WAIT_TIMEOUT = 3000;

/** Scraper polling interval (ms) */
export const SCRAPE_INTERVAL = 10000;

/** Max number of log entries to keep in state */
export const MAX_LOG_ENTRIES = 200;
