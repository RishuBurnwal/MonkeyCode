import assert from "node:assert/strict";
import test from "node:test";

import {
  getRecommendedTaskQuickInputs,
  getTaskQuickInputTextWidthUnits,
  getTaskQuickInputVisibleCount,
  incrementTaskQuickInput,
  normalizeTaskQuickInputs,
  parseTaskQuickInputStorage,
  shouldRecordShortQuickInput,
  TASK_QUICK_INPUT_EXPIRE_MS,
  TASK_QUICK_INPUT_STORAGE_KEY,
} from "../src/components/console/task/task-quick-inputs.ts";

test("Task shortcut input does not initialize built-in items", () => {
  assert.deepEqual(normalizeTaskQuickInputs([]), []);
});

test("Task shortcut input will merge duplicates and sort them", () => {
  const now = 1_000;
  const items = normalizeTaskQuickInputs([
    { text: "examine", count: 2, updatedAt: 80 },
    { text: "continue", count: 4, updatedAt: 70 },
    { text: "examine", count: 5, updatedAt: 90 },
  ], now);

  assert.equal(items[0].text, "examine");
  assert.equal(items[0].count, 5);
  assert.equal(items[1].text, "continue");
  assert.equal(items[1].count, 4);
});

test("Task shortcut input will clear records that have not been used for more than 30 days", () => {
  const now = 10_000_000_000;
  const items = normalizeTaskQuickInputs([
    { text: "continue", count: 4, updatedAt: now - TASK_QUICK_INPUT_EXPIRE_MS + 1 },
    { text: "examine", count: 5, updatedAt: now - TASK_QUICK_INPUT_EXPIRE_MS - 1 },
  ], now);

  assert.deepEqual(items.map((item) => item.text), ["continue"]);
});

test("Task shortcut input only automatically records ordinary messages of less than 10 characters", () => {
  assert.equal(shouldRecordShortQuickInput("Continue"), true);
  assert.equal(shouldRecordShortQuickInput("123456789"), true);
  assert.equal(shouldRecordShortQuickInput("1234567890"), false);
  assert.equal(shouldRecordShortQuickInput("/restart"), false);
});

test("Task shortcut input is only recommended for short messages used more than 3 times", () => {
  const now = 1_000;
  const items = normalizeTaskQuickInputs([
    { text: "continue", count: 3, updatedAt: 80 },
    { text: "examine", count: 4, updatedAt: 90 },
    { text: "Commit now", count: 5, updatedAt: 100 },
  ], now);
  const recommended = getRecommendedTaskQuickInputs(items);

  assert.deepEqual(recommended.map((item) => item.text), ["examine"]);
});

test("After the task shortcut input is adopted, the number of times can be increased", () => {
  const updated = incrementTaskQuickInput([
    { text: "examine", count: 4, updatedAt: 100 },
  ], "examine", { force: true, now: 120 });

  assert.equal(updated[0].text, "examine");
  assert.equal(updated[0].count, 5);
  assert.equal(updated[0].updatedAt, 120);
});

test("Task shortcut input can parse illegal localStorage content", () => {
  assert.deepEqual(parseTaskQuickInputStorage("not json"), []);
  assert.deepEqual(parseTaskQuickInputStorage(JSON.stringify([{ text: "  OK  ", count: 2, updatedAt: 1 }])), [
    { text: "OK", count: 2, updatedAt: 1 },
  ]);
});

test("Task shortcut input uses a single localStorage key", () => {
  assert.equal(TASK_QUICK_INPUT_STORAGE_KEY, "task-chat-quick-inputs");
});

test("Task shortcut input width calculation is processed as Chinese double width", () => {
  assert.equal(getTaskQuickInputTextWidthUnits("ab"), 2);
  assert.equal(getTaskQuickInputTextWidthUnits("continue"), 8);
  assert.equal(getTaskQuickInputTextWidthUnits("ayou"), 4);
});

test("Task shortcut input determines more menus based on container width", () => {
  const now = 1_000;
  const items = normalizeTaskQuickInputs([
    { text: "continue", count: 8, updatedAt: 100 },
    { text: "examine", count: 7, updatedAt: 90 },
    { text: "submit", count: 6, updatedAt: 80 },
    { text: "test", count: 5, updatedAt: 70 },
    { text: "repair", count: 4, updatedAt: 60 },
  ], now);

  assert.equal(getTaskQuickInputVisibleCount(items.slice(0, 3), 172, "More"), 1);
  assert.equal(getTaskQuickInputVisibleCount(items, 140, "More"), 1);
  assert.equal(getTaskQuickInputVisibleCount(items, 250, "More"), 2);
});
