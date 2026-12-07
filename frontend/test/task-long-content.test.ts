import assert from "node:assert/strict"
import test from "node:test"

import {
  createLongContentFileName,
  createLongContentTextFile,
  hasCrossedTaskContentLimit,
  mergeLongContentFollowUp,
} from "../src/components/console/task/task-long-content.ts"

test("Only fires when the content crosses the character limit for the first time", () => {
  assert.equal(hasCrossedTaskContentLimit(9999, 10000, 10000), false)
  assert.equal(hasCrossedTaskContentLimit(10000, 10001, 10000), true)
  assert.equal(hasCrossedTaskContentLimit(10001, 10002, 10000), false)
  assert.equal(hasCrossedTaskContentLimit(10001, 10000, 10000), false)
})

test("Generate stable TXT file names using UTC time", () => {
  const date = new Date("2026-07-17T15:30:45.123Z")
  assert.equal(createLongContentFileName(date), "long-input-20260717-153045.txt")
})

test("Create UTF-8 TXT files that preserve Chinese Emoji and line breaks", async () => {
  const content = "Requirements Description\nHello, MonkeyCode. \nEmoji: 🚀"
  const file = createLongContentTextFile(content, "long-input-20260717-153045.txt", 123)

  assert.equal(file.name, "long-input-20260717-153045.txt")
  assert.equal(file.type, "text/plain;charset=utf-8")
  assert.equal(file.lastModified, 123)
  assert.equal(await file.text(), content)
  assert.equal(file.size, new TextEncoder().encode(content).byteLength)
})

test("Merge updated text with delayed speech during conversion", () => {
  assert.equal(mergeLongContentFollowUp("", null), "")
  assert.equal(mergeLongContentFollowUp("", "Voice instructions"), "Voice instructions")
  assert.equal(mergeLongContentFollowUp("Text updated", null), "Text updated")
  assert.equal(mergeLongContentFollowUp("Text updated", "Voice instructions"), "Text updated\nVoice instructions")
  assert.equal(mergeLongContentFollowUp("Text updated\n", "Voice instructions"), "Text updated\nVoice instructions")
})
