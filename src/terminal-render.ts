/**
 * Rendering and wheel settings for the session terminals.
 *
 * Scrolling back through long agent output (Claude Code, Codex and similar
 * tools print many coloured lines) was slow because xterm's default DOM
 * renderer rebuilds the HTML of every visible row on each wheel step. The
 * WebGL renderer draws the same rows from a glyph texture in a few
 * milliseconds. This module holds the parts that do not need a browser, so
 * they can be tested on their own.
 */

/** Options passed to every `Terminal` that affect scrolling. */
export const TERMINAL_SCROLL_OPTIONS = {
  scrollback: 5000,
  // Trackpads already scroll smoothly. A discrete wheel gets an animation
  // per event instead, see `wheelSmoothDuration`.
  smoothScrollDuration: 0,
  scrollSensitivity: 1,
  // Alt (Option) + wheel moves five times as far through long output.
  fastScrollModifier: "alt",
  fastScrollSensitivity: 5,
} as const;

/** Animation length for one notch of a discrete mouse wheel. */
export const WHEEL_SMOOTH_MS = 120;

/** Browsers report one notch of a classic mouse wheel as a multiple of this. */
const WHEEL_NOTCH = 120;

/** The parts of a `WheelEvent` the classifier reads. */
export interface WheelSample {
  deltaMode: number;
  deltaX: number;
  deltaY: number;
  /** Non-standard, set by WebKit and Chromium. */
  wheelDeltaY?: number;
}

const DOM_DELTA_PIXEL = 0;

/**
 * Whether the event comes from a notched mouse wheel rather than a trackpad
 * or a free-spinning wheel. Line and page deltas are always a wheel. Pixel
 * deltas are a wheel when the legacy `wheelDeltaY` is a whole number of
 * notches and there is no sideways movement.
 */
export function isDiscreteWheel(event: WheelSample): boolean {
  if (event.deltaMode !== DOM_DELTA_PIXEL) {
    return true;
  }
  if (event.deltaY === 0 || event.deltaX !== 0) {
    return false;
  }
  const legacy = event.wheelDeltaY;
  if (legacy === undefined || legacy === 0 || !Number.isFinite(legacy)) {
    return false;
  }
  return Math.abs(legacy) % WHEEL_NOTCH === 0;
}

/**
 * `smoothScrollDuration` for this wheel event. A notched wheel jumps several
 * rows at once, so it is animated; a trackpad already sends many small,
 * eased steps and an extra animation would only make it lag behind.
 */
export function wheelSmoothDuration(event: WheelSample): number {
  return isDiscreteWheel(event) ? WHEEL_SMOOTH_MS : 0;
}

/** At most this many tabs hold a WebGL context; browsers cap them at about 16. */
export const MAX_GPU_TABS = 6;

/** After this many failures or context losses, every tab stays on the DOM renderer. */
export const MAX_GPU_FAILURES = 3;

/**
 * Decides which tabs use the WebGL renderer. The most recently shown tabs
 * keep a context; older ones fall back to the DOM renderer, which is fine
 * while they are hidden. Repeated failures turn WebGL off for the app run.
 */
export class GpuSlots {
  private readonly order: string[] = [];
  private failures = 0;

  constructor(
    private readonly limit = MAX_GPU_TABS,
    private readonly maxFailures = MAX_GPU_FAILURES,
  ) {}

  /** WebGL is still allowed. */
  get enabled(): boolean {
    return this.failures < this.maxFailures;
  }

  has(key: string): boolean {
    return this.order.includes(key);
  }

  /**
   * Mark `key` as the newest tab with a context. Returns the tabs that must
   * give theirs up, oldest first. Returns nothing when WebGL is off.
   */
  use(key: string): string[] {
    if (!this.enabled) {
      return [];
    }
    this.drop(key);
    this.order.push(key);
    const evicted: string[] = [];
    while (this.order.length > this.limit) {
      const oldest = this.order.shift();
      if (oldest !== undefined) {
        evicted.push(oldest);
      }
    }
    return evicted;
  }

  /** The tab closed or lost its context. */
  drop(key: string): void {
    const index = this.order.indexOf(key);
    if (index !== -1) {
      this.order.splice(index, 1);
    }
  }

  /**
   * WebGL failed to start or lost its context for `key`. Returns every tab
   * that must go back to the DOM renderer: just `key`, or all of them once
   * WebGL is turned off.
   */
  fail(key: string): string[] {
    this.drop(key);
    this.failures += 1;
    if (this.enabled) {
      return [key];
    }
    const all = [key, ...this.order];
    this.order.length = 0;
    return all;
  }
}
