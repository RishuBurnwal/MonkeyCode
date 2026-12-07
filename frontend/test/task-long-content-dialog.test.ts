import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import cn from "../src/i18n/resources/cn.ts"
import en from "../src/i18n/resources/en.ts"

const source = readFileSync(
  new URL("../src/components/console/task/task-long-content-dialog.tsx", import.meta.url),
  "utf8",
)

test("Convert pop-ups to display file information and lock operations during upload", () => {
  assert.match(source, /export function TaskLongContentDialog/)
  assert.match(source, /characterCount/)
  assert.match(source, /filename/)
  assert.match(source, /MAX_TASK_UPLOAD_FILE_SIZE_LABEL/)
  assert.match(source, /disabled=\{converting\}/)
  assert.match(source, /if \(converting\) return/)
  assert.match(source, /void onConfirm\(\)/)
})

test("Conversion pop-up window provides Chinese and English resources", () => {
  assert.equal(cn.taskDetail.chat.longContent.title, en.taskDetail.chat.longContent.title)
  assert.equal(cn.taskDetail.chat.longContent.convert, en.taskDetail.chat.longContent.convert)
  assert.equal(cn.taskDetail.chat.longContent.converting, en.taskDetail.chat.longContent.converting)
  assert.equal(cn.taskDetail.chat.longContent.addDescription, en.taskDetail.chat.longContent.addDescription)
  assert.equal(en.taskDetail.chat.longContent.title, "Content exceeds the length limit")
  assert.equal(en.taskDetail.chat.longContent.convert, "Convert to TXT attachment")
  assert.equal(en.taskDetail.chat.longContent.converting, "Converting and uploading...")
  assert.equal(en.taskDetail.chat.longContent.addDescription, "TXT attachment created. Add a message before sending.")
})
