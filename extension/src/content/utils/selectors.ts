// ─── DOM Selectors for Binance Square ────────────────────────────
// These are centralized so they can be easily updated if Binance changes its DOM.

/** Trending posts feed container */
export const FEED_CONTAINER = '[class*="feed"], [class*="post-list"], [data-testid*="feed"]';

/** Individual post card in the feed */
export const POST_CARD = '[class*="post-card"], [class*="feed-item"], article';

/** Text content within a post card */
export const POST_TEXT = '[class*="post-content"], [class*="post-text"], [class*="content-text"], p';

/** Author name within a post card */
export const POST_AUTHOR = '[class*="author"], [class*="user-name"], [class*="nickname"]';

/** The "Create Post" / "Write" editor area */
export const EDITOR_SELECTOR = '[contenteditable="true"], textarea[class*="editor"], [class*="post-editor"] [contenteditable], [data-testid*="editor"]';

/** The "Post" / "Publish" submit button */
export const POST_BUTTON_SELECTOR = 'button[class*="submit"], button[class*="post-btn"], button[class*="publish"], [data-testid*="submit"]';

/** Coin autocomplete dropdown (appears after typing $) */
export const COIN_DROPDOWN_SELECTOR = '[class*="mention-dropdown"], [class*="coin-dropdown"], [class*="autocomplete"], [class*="suggestion-list"], [class*="ticker-list"]';

/** Tag/hashtag picker dropdown (appears after typing #) */
export const TAG_DROPDOWN_SELECTOR = '[class*="hashtag-dropdown"], [class*="tag-dropdown"], [class*="autocomplete"], [class*="suggestion-list"], [class*="topic-list"]';

/** Dropdown item within coin/tag pickers */
export const DROPDOWN_ITEM = '[class*="item"], [class*="option"], [class*="suggestion"], li';

/** "Create Post" / "Write a post" button to open editor */
export const CREATE_POST_BUTTON = '[class*="create-post"], [class*="write-post"], button[class*="new-post"]';
