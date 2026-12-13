import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  GpuSlots,
  isDiscreteWheel,
  MAX_GPU_FAILURES,
  MAX_GPU_TABS,
  TERMINAL_SCROLL_OPTIONS,
  WHEEL_SMOOTH_MS,
  wheelSmoothDuration,
} from "./terminal-render.js";

const PIXEL = 0;
const LINE = 1;
const PAGE = 2;

test("scroll options keep 5000 lines and no global smooth scroll", () => {
  assert.equal(TERMINAL_SCROLL_OPTIONS.scrollback, 5000);
  assert.equal(TERMINAL_SCROLL_OPTIONS.smoothScrollDuration, 0);
  assert.equal(TERMINAL_SCROLL_OPTIONS.scrollSensitivity, 1);
  assert.equal(TERMINAL_SCROLL_OPTIONS.fastScrollModifier, "alt");
  assert.ok(TERMINAL_SCROLL_OPTIONS.fastScrollSensitivity > 1);
});

test("line and page wheel deltas are a notched wheel", () => {
  assert.equal(isDiscreteWheel({ deltaMode: LINE, deltaX: 0, deltaY: 3 }), true);
  assert.equal(isDiscreteWheel({ deltaMode: PAGE, deltaX: 0, deltaY: -1 }), true);
});

test("pixel deltas with whole wheel notches are a notched wheel", () => {
  assert.equal(
    isDiscreteWheel({ deltaMode: PIXEL, deltaX: 0, deltaY: 100, wheelDeltaY: -120 }),
    true,
  );
  assert.equal(
    isDiscreteWheel({ deltaMode: PIXEL, deltaX: 0, deltaY: -200, wheelDeltaY: 240 }),
    true,
  );
});

test("trackpad pixel deltas are not a notched wheel", () => {
  // Small, fractional steps with no legacy notch value.
  assert.equal(isDiscreteWheel({ deltaMode: PIXEL, deltaX: 0, deltaY: 3.5 }), false);
  // Legacy value that is not a whole notch.
  assert.equal(
    isDiscreteWheel({ deltaMode: PIXEL, deltaX: 0, deltaY: 12, wheelDeltaY: -36 }),
    false,
  );
  // Diagonal two-finger movement.
  assert.equal(
    isDiscreteWheel({ deltaMode: PIXEL, deltaX: 4, deltaY: 40, wheelDeltaY: -120 }),
    false,
  );
  // Horizontal only.
  assert.equal(
    isDiscreteWheel({ deltaMode: PIXEL, deltaX: 10, deltaY: 0, wheelDeltaY: 0 }),
    false,
  );
});

test("only a notched wheel gets the scroll animation", () => {
  assert.equal(wheelSmoothDuration({ deltaMode: LINE, deltaX: 0, deltaY: 3 }), WHEEL_SMOOTH_MS);
  assert.equal(wheelSmoothDuration({ deltaMode: PIXEL, deltaX: 0, deltaY: 2.25 }), 0);
  assert.ok(WHEEL_SMOOTH_MS > 0 && WHEEL_SMOOTH_MS <= 150, "short enough not to feel late");
});

test("GpuSlots keeps the most recently shown tabs and evicts the oldest", () => {
  const slots = new GpuSlots(2);
  assert.deepEqual(slots.use("a"), []);
  assert.deepEqual(slots.use("b"), []);
  // Showing "a" again makes "b" the oldest.
  assert.deepEqual(slots.use("a"), []);
  assert.deepEqual(slots.use("c"), ["b"]);
  assert.equal(slots.has("a"), true);
  assert.equal(slots.has("b"), false);
  assert.equal(slots.has("c"), true);
});

test("GpuSlots frees the slot of a closed tab", () => {
  const slots = new GpuSlots(2);
  slots.use("a");
  slots.use("b");
  slots.drop("a");
  assert.deepEqual(slots.use("c"), []);
  assert.equal(slots.has("a"), false);
});

test("GpuSlots default limit stays under the browser context cap", () => {
  assert.ok(MAX_GPU_TABS >= 1 && MAX_GPU_TABS < 16);
  const slots = new GpuSlots();
  for (let i = 0; i < MAX_GPU_TABS; i += 1) {
    assert.deepEqual(slots.use(`t${i}`), []);
  }
  assert.deepEqual(slots.use("extra"), ["t0"]);
});

test("GpuSlots turns WebGL off for every tab after repeated failures", () => {
  const slots = new GpuSlots(4, 2);
  slots.use("a");
  slots.use("b");
  assert.deepEqual(slots.fail("a"), ["a"]);
  assert.equal(slots.enabled, true);
  assert.equal(slots.has("b"), true);
  slots.use("c");
  assert.deepEqual(slots.fail("c"), ["c", "b"]);
  assert.equal(slots.enabled, false);
  assert.equal(slots.has("b"), false);
  assert.deepEqual(slots.use("d"), []);
  assert.equal(slots.has("d"), false, "no new contexts once off");
});

test("GpuSlots default failure limit allows a retry", () => {
  assert.ok(MAX_GPU_FAILURES > 1);
});

test("session terminals use the WebGL renderer and the shared scroll options", () => {
  const source = readFileSync("src/terminal.ts", "utf8");
  assert.match(source, /from "@xterm\/addon-webgl"/);
  assert.match(source, /\.\.\.TERMINAL_SCROLL_OPTIONS/);
  assert.match(source, /attachCustomWheelEventHandler/);
  assert.match(source, /onContextLoss/);
  assert.doesNotMatch(source, /scrollback: \d+/, "scrollback is set in terminal-render.ts");
});
