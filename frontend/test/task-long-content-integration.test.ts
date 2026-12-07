import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const source = readFileSync(
  new URL("../src/components/console/task/chat-inputbox.tsx", import.meta.url),
  "utf8",
)

test("Input box layout super long text conversion state", () => {
  assert.match(source, /hasCrossedTaskContentLimit\(content\.length, nextContent\.length, MAX_TASK_CONTENT_LENGTH\)/)
  assert.match(source, /setLongContentPromptPending\(true\)/)
  assert.match(source, /if \(contentLength <= MAX_TASK_CONTENT_LENGTH\)/)
  assert.match(source, /if \(!longContentPromptPending \|\| isComposing \|\| !canUseIdleControls\)/)
  assert.match(source, /openLongContentDialog\(\)/)
  assert.match(source, /setLongContentPromptSuppressed\(true\)/)
})

test("Confirm the conversion of multiplexed upload links and protect the original text of failure", () => {
  assert.match(source, /createLongContentTextFile\(longContentDraft\.content, longContentDraft\.filename\)/)
  assert.match(source, /await uploadTaskFile\(file\)/)
  assert.match(source, /if \(!handleUploaded\(uploadedFile\)\)/)
  assert.match(source, /removeTaskInputDraft\(taskId\)/)
  assert.match(source, /setContent\(''\)/)
  assert.match(source, /error instanceof TaskUploadFileTooLargeError/)
  assert.match(source, /taskDetail\.chat\.longContent\.convertFailed/)
})

test("StrictMode lifecycle competes with attachments to keep transition state safe", () => {
  assert.match(source, /React\.useEffect\(\(\) => \{\s+mountedRef\.current = true\s+return \(\) => \{\s+mountedRef\.current = false/)
  assert.match(source, /const uploadedFilesRef = useRef\(uploadedFiles\)/)
  assert.match(source, /if \(uploadedFilesRef\.current\.length >= MAX_UPLOADED_FILES\)/)
})

test("All user text update entries uniformly perform out-of-bounds detection", () => {
  assert.match(source, /const handleTextRecognized = \(text: string\) => \{[\s\S]+?selectedQuickInputRef\.current = null\s+handleContentChange\(text\)/)
  assert.match(source, /selectedQuickInputRef\.current = normalizedText\s+handleContentChange\(normalizedText\)/)
  assert.match(source, /const nextContent = `[^`]+`\s+handleContentChange\(nextContent\)/)
})

test("Delay speech results during conversion and avoid overwriting updated body text", () => {
  assert.match(source, /const deferredRecognizedTextRef = useRef<string \| null>\(null\)/)
  assert.match(source, /if \(longContentDraft \|\| longContentConverting\) \{\s+deferredRecognizedTextRef\.current = text/)
  assert.match(source, /contentRef\.current === conversionContent/)
  assert.match(source, /mergeLongContentFollowUp\(currentContent, deferredRecognizedText\)/)
  assert.match(source, /appendDeferredRecognizedText\(longContentDraft\.content\)/)
})

test("The over-limit prompt provides a manual conversion entrance and renders a confirmation pop-up window.", () => {
  assert.match(source, /taskDetail\.chat\.longContent\.manualConvert/)
  assert.match(source, /<TaskLongContentDialog/)
  assert.match(source, /characterCount=\{longContentDraft\?\.content\.length \?\? contentLength\}/)
  assert.match(source, /converting=\{longContentConverting\}/)
})
