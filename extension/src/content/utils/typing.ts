import {
    TYPING_DELAY_MIN,
    TYPING_DELAY_MAX,
    THINKING_PAUSE_INTERVAL_MIN,
    THINKING_PAUSE_INTERVAL_MAX,
    THINKING_PAUSE_DURATION_MIN,
    THINKING_PAUSE_DURATION_MAX,
    PICKER_WAIT_TIMEOUT,
} from '../../shared/config';
import { DROPDOWN_ITEM } from './selectors';

// ─── Utility Helpers ─────────────────────────────────────────────

/** Sleep for a given number of milliseconds */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Random integer between min and max (inclusive) */
export function randomBetween(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Generate a simple unique ID */
export function uid(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ─── DOM Helpers ─────────────────────────────────────────────────

/** Wait for a DOM element to appear, polling every 100ms */
export async function waitForElement(
    selector: string,
    timeout: number = PICKER_WAIT_TIMEOUT,
): Promise<Element | null> {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        const el = document.querySelector(selector);
        if (el) return el;
        await sleep(100);
    }
    return null;
}

// ─── Layer 1: Native Value Setter (for <input> / <textarea>) ────

/**
 * Bypass React's synthetic value property by calling the native
 * HTMLInputElement/HTMLTextAreaElement prototype setter directly.
 */
export function setNativeValue(
    element: HTMLInputElement | HTMLTextAreaElement,
    value: string,
): void {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
    )?.set;
    const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value',
    )?.set;

    const setter =
        element instanceof HTMLTextAreaElement
            ? nativeTextAreaValueSetter
            : nativeInputValueSetter;

    setter?.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
}

// ─── Layer 2: ContentEditable Character-by-Character Typing ──────

/**
 * Type a single character into a contenteditable element with
 * full synthetic event chain: keydown → DOM insert → input → keyup.
 */
export async function typeChar(
    element: HTMLElement,
    char: string,
): Promise<void> {
    const keyCode = char.charCodeAt(0);

    // keydown
    element.dispatchEvent(
        new KeyboardEvent('keydown', {
            key: char,
            code: char === '\n' ? 'Enter' : `Key${char.toUpperCase()}`,
            keyCode,
            which: keyCode,
            bubbles: true,
            cancelable: true,
        }),
    );

    // Handle newline
    if (char === '\n') {
        const br = document.createElement('br');
        element.appendChild(br);
    } else {
        const textNode = document.createTextNode(char);
        element.appendChild(textNode);
    }

    // Move caret to end
    const selection = window.getSelection();
    if (selection) {
        const range = document.createRange();
        range.selectNodeContents(element);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
    }

    // InputEvent (this is what React/Draft.js actually listens to)
    element.dispatchEvent(
        new InputEvent('input', {
            bubbles: true,
            cancelable: true,
            inputType: char === '\n' ? 'insertParagraph' : 'insertText',
            data: char === '\n' ? null : char,
        }),
    );

    // keyup
    element.dispatchEvent(
        new KeyboardEvent('keyup', {
            key: char,
            code: char === '\n' ? 'Enter' : `Key${char.toUpperCase()}`,
            keyCode,
            which: keyCode,
            bubbles: true,
        }),
    );
}

/**
 * Type a full string into a contenteditable element, character by
 * character, with human-like delays and occasional "thinking" pauses.
 */
export async function typeText(
    element: HTMLElement,
    text: string,
): Promise<void> {
    let charsSinceLastPause = 0;
    const nextPauseAt = randomBetween(
        THINKING_PAUSE_INTERVAL_MIN,
        THINKING_PAUSE_INTERVAL_MAX,
    );

    for (const char of text) {
        await typeChar(element, char);
        charsSinceLastPause++;

        // Human-like typing delay
        await sleep(randomBetween(TYPING_DELAY_MIN, TYPING_DELAY_MAX));

        // Occasional "thinking" pause
        if (charsSinceLastPause >= nextPauseAt) {
            await sleep(
                randomBetween(THINKING_PAUSE_DURATION_MIN, THINKING_PAUSE_DURATION_MAX),
            );
            charsSinceLastPause = 0;
        }
    }
}

// ─── Layer 3: execCommand Fallback ───────────────────────────────

/**
 * Use document.execCommand('insertText') as a nuclear fallback.
 * Deprecated but still the most reliable method for many contenteditable
 * implementations — fires all internal mutation observers.
 */
export async function execCommandType(
    element: HTMLElement,
    text: string,
): Promise<void> {
    element.focus();
    for (const char of text) {
        if (char === '\n') {
            document.execCommand('insertParagraph', false);
        } else {
            document.execCommand('insertText', false, char);
        }
        await sleep(randomBetween(TYPING_DELAY_MIN, TYPING_DELAY_MAX));
    }
}

// ─── Smart Type: Auto-Detect Strategy ─────────────────────────────

/**
 * Detect the element type and use the appropriate typing strategy.
 */
export async function smartType(
    element: Element,
    text: string,
): Promise<void> {
    if (
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLInputElement
    ) {
        setNativeValue(element, text);
    } else if (element.getAttribute('contenteditable') === 'true') {
        await typeText(element as HTMLElement, text);
    } else {
        await execCommandType(element as HTMLElement, text);
    }
}

// ─── Picker Interaction: $COIN and #TAG ──────────────────────────

/**
 * Type a trigger character ($ or #), then a keyword, wait for the
 * autocomplete dropdown, and select the matching item.
 */
export async function selectFromPicker(
    editor: HTMLElement,
    trigger: '$' | '#',
    keyword: string,
    dropdownSelector: string,
    maxWaitMs: number = PICKER_WAIT_TIMEOUT,
): Promise<boolean> {
    // 1. Type the trigger character
    await typeChar(editor, trigger);
    await sleep(randomBetween(100, 200));

    // 2. Type the keyword character-by-character
    for (const char of keyword) {
        await typeChar(editor, char);
        await sleep(randomBetween(60, 130));
    }

    // 3. Wait for autocomplete dropdown
    const dropdown = await waitForElement(dropdownSelector, maxWaitMs);
    if (!dropdown) {
        console.warn(
            `[Curator] Picker dropdown not found for ${trigger}${keyword}, pressing Enter as fallback`,
        );
        // Fallback: press Enter to select the first suggestion (if any)
        editor.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                bubbles: true,
            }),
        );
        await sleep(randomBetween(100, 300));
        return false;
    }

    // 4. Find the matching item in the dropdown
    const items = dropdown.querySelectorAll(DROPDOWN_ITEM);
    const match = Array.from(items).find((item) => {
        const text = item.textContent?.toLowerCase() ?? '';
        return text.includes(keyword.toLowerCase());
    });

    if (!match) {
        // Click the first available item
        const firstItem = items[0] as HTMLElement | undefined;
        if (firstItem) {
            await sleep(randomBetween(200, 400));
            firstItem.click();
        } else {
            // Press Enter as last resort
            editor.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'Enter',
                    code: 'Enter',
                    keyCode: 13,
                    bubbles: true,
                }),
            );
        }
        await sleep(randomBetween(100, 300));
        return true;
    }

    // 5. Click the match with a human-like delay
    await sleep(randomBetween(200, 500));
    (match as HTMLElement).click();
    await sleep(randomBetween(150, 400));
    return true;
}

// ─── Mouse Simulation ────────────────────────────────────────────

/** Simulate mouse movement to a target element */
export function simulateMouseMoveTo(element: HTMLElement): void {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2 + randomBetween(-5, 5);
    const y = rect.top + rect.height / 2 + randomBetween(-5, 5);

    element.dispatchEvent(
        new MouseEvent('mousemove', {
            clientX: x,
            clientY: y,
            bubbles: true,
        }),
    );
    element.dispatchEvent(
        new MouseEvent('mouseover', {
            clientX: x,
            clientY: y,
            bubbles: true,
        }),
    );
}
