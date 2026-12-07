# Convert long conversation text to TXT attachment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Detect text exceeding 10,000 words in the task details dialog input box, upload the complete content as a TXT attachment after user confirmation, and retain the existing rules sent after supplementary explanations.**Architecture:** `task-long-content.ts` provides independently testable out-of-bounds judgment, time naming and UTF-8 file creation functions, `task-long-content-dialog.tsx` is responsible for the confirmation interface, and `chat-inputbox.tsx` only arranges pending prompts, cancel suppression, asynchronous upload and attachment status. The upload continues by calling `uploadTaskFile()`, and the backend interface and non-empty text validation remain as they are.

**Tech Stack:** React 19, TypeScript 5.9, Tailwind CSS 4, i18next, Node.js Test Runner, Vite 7

## Global Constraints- The first issue only covers the task details dialog input box `TaskChatInputBox`.
- The upper limit of characters remains `MAX_TASK_CONTENT_LENGTH = 10000`, and the length calculation follows JavaScript `string.length`.
- TXT file names are fixed to use `long-input-YYYYMMDD-HHmmss.txt` UTC time format.
- TXT MIME type uses `text/plain;charset=utf-8`.
- The user needs to add non-empty description text before sending, and the front-end and back-end message verification remains as it is.
- Continue to use up to 3 attachments and 2MB per file limit.
- Keep the input content intact when canceling, uploading fails, attachment is full and file is too large.
- Record the prompt status during task execution, and use the latest complete text pop-up window after returning to idle time.- Maintain existing file selection, file pasting, drag-and-drop upload, artboard attachment, queue sending, and draft resume behaviors.
- New interface copy must provide both Simplified Chinese and English resources.
- Each functional task follows TDD and uses independent Chinese submission.---

### Task 1: Very long text pure function

**Files:**
- Create: `frontend/src/components/console/task/task-long-content.ts`
- Create: `frontend/test/task-long-content.test.ts`

**Interfaces:**
- Consumes: `previousLength: number`, `nextLength: number`, `maxLength: number`, `Date`, complete text and target file name.
- Produces: `hasCrossedTaskContentLimit(previousLength, nextLength, maxLength): boolean`.
- Produces: `createLongContentFileName(date: Date): string`.
- Produces: `createLongContentTextFile(content: string, filename: string, lastModified?: number): File`.

- [ ] **Step 1: Write a failing pure function test**

Create `frontend/test/task-long-content.test.ts`:```ts
import assert from "node:assert/strict"
import test from "node:test"import {
  createLongContentFileName,
  createLongContentTextFile,
  hasCrossedTaskContentLimit,
} from "../src/components/console/task/task-long-content.ts"

test("Only triggered when the content crosses the upper character limit for the first time", () => {
  assert.equal(hasCrossedTaskContentLimit(9999, 10000, 10000), false)
  assert.equal(hasCrossedTaskContentLimit(10000, 10001, 10000), true)
  assert.equal(hasCrossedTaskContentLimit(10001, 10002, 10000), false)
  assert.equal(hasCrossedTaskContentLimit(10001, 10000, 10000), false)
})

test("Generate stable TXT file name using UTC time", () => {
  const date = new Date("2026-07-17T15:30:45.123Z")
  assert.equal(createLongContentFileName(date), "long-input-20260717-153045.txt")
})test("Create a UTF-8 TXT file that preserves Chinese Emoji and line breaks", async () => {
  const content = "Requirement description\nHello, MonkeyCode.\nEmoji: 🚀"
  const file = createLongContentTextFile(content, "long-input-20260717-153045.txt", 123) assert.equal(file.name, "long-input-20260717-153045.txt")
  assert.equal(file.type, "text/plain;charset=utf-8")
  assert.equal(file.lastModified, 123)
  assert.equal(await file.text(), content)
  assert.equal(file.size, new TextEncoder().encode(content).byteLength)
})
```- [ ] **Step 2: Run the test and confirm failure**

Run:```bash
cd frontend
tsx --test test/task-long-content.test.ts
```Expected: FAIL, indicating that `task-long-content.ts` cannot be parsed.

- [ ] **Step 3: Implement the minimal pure function module**Create `frontend/src/components/console/task/task-long-content.ts`:```ts
export const hasCrossedTaskContentLimit = (
  previousLength: number,
  nextLength: number,
  maxLength: number,
) => previousLength <= maxLength && nextLength > maxLength

export const createLongContentFileName = (date: Date) => {
  const iso = date.toISOString()
  const day = iso.slice(0, 10).replaceAll("-", "")
  const time = iso.slice(11, 19).replaceAll(":", "")
  return `long-input-${day}-${time}.txt`
}

export const createLongContentTextFile = (
  content: string,
  filename: string,
  lastModified = Date.now(),
) => new File([content], filename, {
  type: "text/plain;charset=utf-8",
  lastModified,
})
```- [ ] **Step 4: Run the special test and confirm it passes**

Run:```bash
cd frontend
tsx --test test/task-long-content.test.ts
```Expected: PASS in all 3 tests.- [ ] **Step 5: Check and submit pure functions**

Run:```bash
git diff --check
git add frontend/src/components/console/task/task-long-content.ts frontend/test/task-long-content.test.ts
git commit -m "Add ultra-long text file conversion tool"
```Expected: Submissions contain only pure functions and real file content tests.

---### Task 2: Conversion confirmation pop-up window and localization**Files:**
- Create: `frontend/src/components/console/task/task-long-content-dialog.tsx`
- Create: `frontend/test/task-long-content-dialog.test.ts`
- Modify: `frontend/src/i18n/resources/cn.ts:4040-4084`
- Modify: `frontend/src/i18n/resources/en.ts:4040-4084`
- Modify: `frontend/test/task-detail-i18n.test.ts:27-83`**Interfaces:**
- Consumes: `open: boolean`, `characterCount: number`, `filename: string`, `converting: boolean`, `onOpenChange(open: boolean): void`, `onConfirm(): void | Promise<void>`.
- Produces: `TaskLongContentDialog`, remains open during upload and locks all operations.
- Produces: `taskDetail.chat.longContent.*` Chinese and English resources.

- [ ] **Step 1: Write failed pop-up window and i18n contract test**Create `frontend/test/task-long-content-dialog.test.ts`:```ts
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import cn from "../src/i18n/resources/cn.ts"
import en from "../src/i18n/resources/en.ts"

const source = readFileSync(
  new URL("../src/components/console/task/task-long-content-dialog.tsx", import.meta.url),
  "utf8",
)test("Convert pop-up window to display file information and lock operation during upload", () => {
  assert.match(source, /export function TaskLongContentDialog/)
  assert.match(source, /characterCount/)
  assert.match(source, /filename/)
  assert.match(source, /MAX_TASK_UPLOAD_FILE_SIZE_LABEL/)
  assert.match(source, /disabled=\{converting\}/)
  assert.match(source, /if \(converting\) return/)
  assert.match(source, /void onConfirm\(\)/)
})test("Convert the pop-up window to provide Chinese and English resources", () => {
  assert.equal(cn.taskDetail.chat.longContent.title, "Content exceeds length limit")
  assert.equal(cn.taskDetail.chat.longContent.convert, "Convert to TXT attachment")
  assert.equal(cn.taskDetail.chat.longContent.converting, "Converting and uploading...")assert.equal(cn.taskDetail.chat.longContent.addDescription, "TXT attachment has been generated, please add explanation before sending")
  assert.equal(en.taskDetail.chat.longContent.title, "Content exceeds the length limit")
  assert.equal(en.taskDetail.chat.longContent.convert, "Convert to TXT attachment")
  assert.equal(en.taskDetail.chat.longContent.converting, "Converting and uploading...")
  assert.equal(en.taskDetail.chat.longContent.addDescription, "TXT attachment created. Add a message before sending.")
})
```Added in resource test of `frontend/test/task-detail-i18n.test.ts`:```ts
assert.equal(cn.taskDetail.chat.longContent.manualConvert, "Convert to TXT")
assert.equal(en.taskDetail.chat.longContent.manualConvert, "Convert to TXT")
```- [ ] **Step 2: Run the test and confirm failure**Run:```bash
cd frontend
tsx --test test/task-long-content-dialog.test.ts test/task-detail-i18n.test.ts
```Expected: FAIL, prompting that the pop-up module or `longContent` resource is missing.

- [ ] **Step 3: Add Chinese and English resources**Added in `taskDetail.chat` of `cn.ts`:```ts
longContent: {
  title: "Content exceeds length limit",
  description: "The current content contains a total of {{count}} words, which can be converted into a TXT attachment and continued with additional explanations.",
  filename: "File name: {{filename}}",
  fileLimit: "The maximum size of a single attachment is {{size}}",
  convert: "Convert to TXT attachment",
  manualConvert: "Convert to TXT",
  converting: "Converting and uploading...",
  convertFailed: "TXT attachment generation failed, please try again",
  addDescription: "The TXT attachment has been generated, please add a description before sending",
},
```Added in `taskDetail.chat` of `en.ts`:```ts
longContent: {
  title: "Content exceeds the length limit",
  description: "This content contains {{count}} characters. Convert it to a TXT attachment, then add a message.",
  filename: "File name: {{filename}}",
  fileLimit: "Maximum attachment size: {{size}}",
  convert: "Convert to TXT attachment",
  manualConvert: "Convert to TXT",
  converting: "Converting and uploading...",convertFailed: "Failed to create the TXT attachment. Please retry.", addDescription: "TXT attachment created. Add a message before sending.",
},
```- [ ] **Step 4: Implement confirmation pop-up window**Create `frontend/src/components/console/task/task-long-content-dialog.tsx`:```tsx
import { useTranslation } from "react-i18next"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { MAX_TASK_UPLOAD_FILE_SIZE_LABEL } from "./task-file-upload"

interface TaskLongContentDialogProps {
  open: boolean
  characterCount: number
  filename: string
  converting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
}

export function TaskLongContentDialog({
  open,
  characterCount,
  filename,
  converting,
  onOpenChange,
  onConfirm,
}: TaskLongContentDialogProps) {
  const { t } = useTranslation()return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (converting) return
        onOpenChange(nextOpen)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("taskDetail.chat.longContent.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("taskDetail.chat.longContent.description", { count: characterCount })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-1 rounded-md border bg-muted/30 p-3 text-sm">
          <div className="break-all">{t("taskDetail.chat.longContent.filename", { filename })}</div>
          <div className="text-xs text-muted-foreground">
            {t("taskDetail.chat.longContent.fileLimit", { size: MAX_TASK_UPLOAD_FILE_SIZE_LABEL })}
          </div>
        </div>
        <AlertDialogFooter><Button
            type="button"
            variant="outline"
            autoFocus
            disabled={converting}
            onClick={() => onOpenChange(false)}
          >
            {t("taskDetail.common.cancel")}
          </Button>
          <Button
            type="button"
            disabled={converting}
            onClick={() => void onConfirm()}
          >
            {converting
              ?t("taskDetail.chat.longContent.converting")
              : t("taskDetail.chat.longContent.convert")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```- [ ] **Step 5: Run pop-up window and i18n test**Run:```bash
cd frontend
tsx --test test/task-long-content-dialog.test.ts test/task-detail-i18n.test.ts
```Expected: All tests PASS.- [ ] **Step 6: Check and submit pop-up tasks**Run:```bash
git diff --check
git add frontend/src/components/console/task/task-long-content-dialog.tsx frontend/src/i18n/resources/cn.ts frontend/src/i18n/resources/en.ts frontend/test/task-long-content-dialog.test.ts frontend/test/task-detail-i18n.test.ts
git commit -m "Add super long text conversion confirmation pop-up window"
```Expected: The submission includes pop-up windows, Chinese and English resources and corresponding tests.

---### Task 3: Dialog input box conversion arrangement**Files:**
- Modify: `frontend/src/components/console/task/chat-inputbox.tsx:1-1159`
- Create: `frontend/test/task-long-content-integration.test.ts`**Interfaces:**
- Consumes: Task 1’s `hasCrossedTaskContentLimit()`, `createLongContentFileName()`, `createLongContentTextFile()`.
- Consumes: Task 2 of `TaskLongContentDialog`.
- Consumes: `uploadTaskFile(file: File): Promise<TaskUploadedFile>`, `TaskUploadFileTooLargeError` and existing `handleUploaded()`.
- Produces: Complete interaction of automatic prompt for first boundary crossing, delayed prompt during execution, cancellation of suppression, manual reopening, successful clearing, and failed retention.

- [ ] **Step 1: Write a failed input box integration contract test**Create `frontend/test/task-long-content-integration.test.ts`:```ts
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const source = readFileSync(
  new URL("../src/components/console/task/chat-inputbox.tsx", import.meta.url),
  "utf8",
)test("Input box layout long text conversion status", () => {
  assert.match(source, /hasCrossedTaskContentLimit\(content\.length, nextContent\.length, MAX_TASK_CONTENT_LENGTH\)/)
  assert.match(source, /setLongContentPromptPending\(true\)/)
  assert.match(source, /if \(contentLength <= MAX_TASK_CONTENT_LENGTH\)/)
  assert.match(source, /if \(!longContentPromptPending \|\| isComposing \|\| !canUseIdleControls\)/)
  assert.match(source, /openLongContentDialog\(\)/)
  assert.match(source, /setLongContentPromptSuppressed\(true\)/)
})test("Confirm the conversion of multiplexed upload links and protect the failed original text", () => {
  assert.match(source, /createLongContentTextFile\(longContentDraft\.content, longContentDraft\.filename\)/)
  assert.match(source, /await uploadTaskFile\(file\)/)
  assert.match(source, /handleUploaded\(uploadedFile\)/)assert.match(source, /removeTaskInputDraft\(taskId\)/)
  assert.match(source, /setContent\(''\)/)
  assert.match(source, /error instanceof TaskUploadFileTooLargeError/)
  assert.match(source, /taskDetail\.chat\.longContent\.convertFailed/)
})test("Over limit prompt provides manual conversion entry and renders confirmation pop-up window", () => {
  assert.match(source, /taskDetail\.chat\.longContent\.manualConvert/)
  assert.match(source, /<TaskLongContentDialog/)
  assert.match(source, /characterCount=\{longContentDraft\?\.content\.length \?\? contentLength\}/)
  assert.match(source, /converting=\{longContentConverting\}/)
})
```- [ ] **Step 2: Run the test and confirm failure**Run:```bash
cd frontend
tsx --test test/task-long-content-integration.test.ts
```Expected: 3 tests FAIL, indicating that the conversion status, upload call and pop-up window rendering are missing.

- [ ] **Step 3: Add import, status and task protection references**Import in `chat-inputbox.tsx`:```ts
import { IconCommand, IconDots, IconFileText, IconLoader, IconPalette, IconReload, IconTrash, IconSend, IconSparkles, IconTerminal2, IconUpload } from "@tabler/icons-react"
import {
  isCompressibleImageFile,
  MAX_TASK_UPLOAD_FILE_SIZE_BYTES,
  MAX_TASK_UPLOAD_FILE_SIZE_LABEL,
  TaskFileUploadDialog,
  TaskUploadedFileItem,
  TaskUploadFileTooLargeError,
  uploadTaskFile,
  type TaskUploadedFile,
} from "./task-file-upload"
import {
  createLongContentFileName,
  createLongContentTextFile,
  hasCrossedTaskContentLimit,
} from "./task-long-content"
import { TaskLongContentDialog } from "./task-long-content-dialog"
```After `QueuedTaskInput` add:```ts
interface LongContentConversionDraft {
  content: string
  filename: string
}
```Add: in the component status area:```tsconst [longContentDraft, setLongContentDraft] = useState<LongContentConversionDraft | null>(null)
const [longContentConverting, setLongContentConverting] = useState(false)
const [longContentPromptPending, setLongContentPromptPending] = useState(false)
const [longContentPromptSuppressed, setLongContentPromptSuppressed] = useState(false)
const currentTaskIdRef = useRef(taskId)
```Update the input lock to:```ts
const inputLocked = autoSendingQueuedInput || longContentConverting
const contentLength = content.length
```At the same time, delete the original `const contentLength = content.length` in the second half of the component to ensure that the dependencies of the automatic prompt effect are initialized before calling.Synchronize the current task after mounted effect:```ts
React.useEffect(() => {
  currentTaskIdRef.current = taskId
  setLongContentDraft(null)
  setLongContentConverting(false)
  setLongContentPromptPending(false)
  setLongContentPromptSuppressed(false)
}, [taskId])
```- [ ] **Step 4: Implement pop-up window opening, cancellation and automatic delay prompt**

After `handleUploaded()` add:```ts
const openLongContentDialog = React.useCallback(() => {
  if (content.length <= MAX_TASK_CONTENT_LENGTH) return

  if (uploadedFiles.length >= MAX_UPLOADED_FILES) {
    toast.error(t("taskDetail.chat.toast.maxFiles", { count: MAX_UPLOADED_FILES }))
    setLongContentPromptSuppressed(true)
    return
  }

  setLongContentDraft({
    content,
    filename: createLongContentFileName(new Date()),
  })
}, [content, t, uploadedFiles.length])const handleLongContentDialogOpenChange = (open: boolean) => {
  if (open || longContentConverting) return
  setLongContentDraft(null)
  setLongContentPromptSuppressed(true)
}

const handleManualLongContentConversion = () => {
  setLongContentPromptPending(false)
  openLongContentDialog()
}

React.useEffect(() => {
  if (contentLength <= MAX_TASK_CONTENT_LENGTH) {
    setLongContentPromptPending(false)
    setLongContentPromptSuppressed(false)
    return
  }

  if (!longContentPromptPending || isComposing || !canUseIdleControls) {
    return
  }setLongContentPromptPending(false)
  openLongContentDialog()
}, [canUseIdleControls, contentLength, isComposing, longContentPromptPending, openLongContentDialog])
```Update `handleContentChange()` to:```ts
const handleContentChange = (nextContent: string) => {
  if (
    selectedQuickInputRef.current
    && normalizeQuickInputText(selectedQuickInputRef.current) !== normalizeQuickInputText(nextContent)
  ) {
    selectedQuickInputRef.current = null
  }

  if (
    !longContentPromptSuppressed
    && hasCrossedTaskContentLimit(content.length, nextContent.length, MAX_TASK_CONTENT_LENGTH)
  ) {
    setLongContentPromptPending(true)
  }

  setContent(nextContent)
}
```Expected: Both normal input and paste go through the same controlled `onChange`; pending remains true during execution, and the effect uses the latest `content` to create a snapshot after idle.- [ ] **Step 5: Implement asynchronous conversion and upload**

Add in the long text processing function area:```ts
const handleConfirmLongContentConversion = async () => {
  if (!longContentDraft || longContentConverting) return

  const conversionTaskId = taskId
  setLongContentConverting(true)
  try {
    const file = createLongContentTextFile(longContentDraft.content, longContentDraft.filename)
    const uploadedFile = await uploadTaskFile(file)

    if (!mountedRef.current || currentTaskIdRef.current !== conversionTaskId) {
      return
    }handleUploaded(uploadedFile)
    removeTaskInputDraft(taskId)
    setContent('')
    setLongContentDraft(null)
    setLongContentPromptPending(false)
    setLongContentPromptSuppressed(false)
    toast.success(t("taskDetail.chat.longContent.addDescription"))
  } catch (error) {
    if (!mountedRef.current || currentTaskIdRef.current !== conversionTaskId) {
      return
    }const message = error instanceof TaskUploadFileTooLargeError
      ? t("taskDetail.chat.toast.fileTooLarge", { size: MAX_TASK_UPLOAD_FILE_SIZE_LABEL })
      : t("taskDetail.chat.longContent.convertFailed")
    toast.error(message)
    console.error("Failed to convert long task input:", error)
  } finally {
    if (mountedRef.current && currentTaskIdRef.current === conversionTaskId) {
      setLongContentConverting(false)
    }
  }
}
```Expected: Successful paths reuse attachment appending and focus restoration through `handleUploaded()`; all failed paths retain `content`, drafts, and existing attachments.

- [ ] **Step 6: Add over-limit operation and confirmation pop-up window**Change the over limit prompt to:```tsx
{contentTooLong && (
  <div className="mt-1 flex items-center justify-between gap-2 px-1 text-xs text-destructive">
    <span>
      {t("taskDetail.chat.contentTooLongInline", {
        overCount: contentLength - MAX_TASK_CONTENT_LENGTH,
        maxCount: MAX_TASK_CONTENT_LENGTH,
      })}
    </span>
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="shrink-0 text-destructive hover:text-destructive"
      disabled={longContentConverting || !canUseIdleControls}
      onClick={handleManualLongContentConversion}
    >
      <IconFileText className="size-3.5" />
      {t("taskDetail.chat.longContent.manualConvert")}
    </Button>
  </div>
)}
```Add before `TaskFileUploadDialog`:```tsx
<TaskLongContentDialog
  open={!!longContentDraft}
  characterCount={longContentDraft?.content.length ?? contentLength}filename={longContentDraft?.filename ?? ""}
  converting={longContentConverting}
  onOpenChange={handleLongContentDialogOpenChange}
  onConfirm={handleConfirmLongContentConversion}
/>
```- [ ] **Step 7: Run regression tests for ad hoc and existing attachments**Run:```bash
cd frontend
tsx --test test/task-long-content.test.ts test/task-long-content-dialog.test.ts test/task-long-content-integration.test.ts test/task-detail-i18n.test.ts test/task-image-compression.test.ts
```Expected: All tests PASS.- [ ] **Step 8: Check and submit input box layout**Run:```bash
git diff --check
git add frontend/src/components/console/task/chat-inputbox.tsx frontend/test/task-long-content-integration.test.ts
git commit -m "Realize the process of converting super long text to attachments"
```Expected: The submission includes input box state layout and integration contract testing.

---

### Task 4: Complete verification and SaaS manual acceptance**Files:**
- Verify: `frontend/src/components/console/task/task-long-content.ts`
- Verify: `frontend/src/components/console/task/task-long-content-dialog.tsx`
- Verify: `frontend/src/components/console/task/chat-inputbox.tsx`
- Verify: `frontend/src/i18n/resources/cn.ts`
- Verify: `frontend/src/i18n/resources/en.ts`

**Interfaces:**
- Consumes: A complete long text conversion process formed by Task 1-3.
- Produces: Automated validation, SaaS interactive acceptance and clean branch status for PR review.- [ ] **Step 1: Run all relevant special tests**Run:```bash
cd frontend
tsx --test test/task-long-content.test.ts test/task-long-content-dialog.test.ts test/task-long-content-integration.test.ts test/task-detail-i18n.test.ts test/task-image-compression.test.ts
```Expected: All tests PASS.

- [ ] **Step 2: Run front-end static check**

Run:```bash
cd frontend
pnpmlint
```Expected: ESLint exit code is 0.

- [ ] **Step 3: Run the online mode build**

Run:```bash
cd frontend
pnpm run build:online
```Expected: TypeScript and Vite built successfully with exit code 0.

- [ ] **Step 4: Start the frontend preview that connects to the SaaS backend**

Start using `deploy-website` skill and background terminal:```bash
cd frontend
TARGET=https://monkeycode-ai.com pnpm run dev:online
```Expected: Vite starts on port `11180`, platform preview address returns HTTP 200, `/api` and WebSocket requests connect to the SaaS backend.- [ ] **Step 5: Complete manual interaction acceptance**

Check item by item:1. Maintain normal sending capability when inputting 10,000 words.
2. When entering the 10001st word, the conversion confirmation pop-up window will automatically open.
3. When pasting more than 10,000 words at a time, a confirmation pop-up window will automatically open and the number of characters in the full text will be correct.
4. The pop-up window remains stable during the Chinese IME combination input and is triggered after the combination is completed.
5. After canceling, the original text will be retained completely, and the pop-up window will not be repeated if you continue typing.
6. Click "Convert to TXT" to reopen the pop-up window.
7. After confirmation, the time-named TXT attachment is displayed, the input box is cleared and the focus is restored.
8. The send button remains disabled only when converting attachments. You can send after filling in the description.9. After deleting the converted attachment, you can continue to input and upload normally.
10. When there are 3 attachments, the original text will be retained and the quantity limit will be prompted.
11. Text that exceeds 2MB will retain the original text and prompt that the file is too large.
12. After the simulated upload fails, the original text and existing attachments remain intact and retry is allowed.
13. Paste very long text while the Agent is executing, and use the latest full-text pop-up window after returning to idle mode.
14. Ordinary file selection, file pasting, drag and drop upload, artboard attachment and queue sending remain normal.
15. The Chinese and English interface copywriting is complete, and the pop-up keyboard focus sequence is correct.- [ ] **Step 6: Summarize branch status**

Run:```bash
git diff --check
git status --short --branch
git log --oneline -5
```Expected: The workspace only retains the existing `.monkeycode/` untracked directory; the branch contains independent Chinese submissions for design, pure functions, pop-up windows and input box layout.