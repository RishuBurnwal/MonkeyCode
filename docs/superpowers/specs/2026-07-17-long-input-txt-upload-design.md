# Converting long conversation text to TXT attachment design

## Background

Issue #885 Hope to improve the input experience of long requirements, PRD and logs. Task dialog input boxes currently leave text intact and disable sending after the content exceeds the 10000 word limit of `MAX_TASK_CONTENT_LENGTH`. Users need to manually create text files and then upload them.

This design provides the ability to convert ultra-long text into TXT attachments in the task details dialog input box, and reuses the existing task attachment upload link.

## Decision confirmed

- The first issue only covers the task details dialog input box `TaskChatInputBox`.
- Ultra-long text conversion adopts a dedicated confirmation process, and file creation and upload are completed with one confirmation.
- The file name is in `long-input-YYYYMMDD-HHmmss.txt` time format.
- After the conversion is completed, the original text will be cleared and the attachment card will be displayed.
- Users need to add explanatory text before sending, and the existing non-empty text verification on the front and back ends remains as it is.
- Retain the complete original text after canceling the conversion, and provide a manual "convert to TXT" entry.

## Target

1. Actively prompt for conversion when the input or pasted content exceeds 10,000 words for the first time.
2. After the user confirms, a UTF-8 TXT file is automatically created and uploaded as an attachment to the current message.
3. After the upload is successful, the user is allowed to continue to enter additional instructions.
4. The user’s original text will be retained completely when the upload fails or is canceled.
5. Inherit the existing attachment number, file size, attachment card, deletion and sending logic.

## Initial period range

- Text input and attachment status for `frontend/src/components/console/task/chat-inputbox.tsx`.
- Extra long text confirmation pop-up window and manual conversion entrance.
- TXT file creation, time naming and upload scheduling.
- Chinese and English interface copywriting.
- Specialized testing, static checking, online builds and SaaS manual acceptance.

## Subsequent scope

- Additional 10,000-word input portals for create tasks, default tasks, and start development.
- Automatically generate file names based on text abstracts.
- Pure attachment message sending and back-end non-empty text verification adjustments.
- Increase model context or message text limit.

## Interaction process

### Automatically trigger1. Record a complete text snapshot when the input content spans from less than 10,000 words to 10,001 words for the first time. Length calculations follow the existing JavaScript `string.length` semantics.
2. After the IME combination input is completed, out-of-bounds judgment is performed to ensure the continuity of the Chinese input process.
3. Open the confirmation pop-up window when the current task is idle and there is still room for attachments.
4. During the execution of the task, it enters the waiting state and continuously synchronizes the latest original text. After the task is idle, the latest complete content will be used to open the confirmation pop-up window.

A confirmation popup displays the current character count, generated file name, 2MB file limit, and confirmation and cancellation of the operation.

### Confirm conversion

1. Lock the input area and pop-up window operations to prevent repeated submissions.
2. Create a `text/plain;charset=utf-8` file using the complete text saved on confirmation.
3. Call the existing `uploadTaskFile()` to perform a 2MB checksum presigned upload.
4. After the upload is successful, append the return value to `uploadedFiles` and clear the input content and local draft.
5. Restore the focus of the input box and prompt the user to add additional information before sending.

Converted attachments are displayed and deleted using existing attachment cards. The send button continues to be controlled by a combination of non-empty description text and a character limit.

### Cancel and re-initiate

After canceling, close the pop-up window and keep the complete text. If the same out-of-bounds state enters suppression mode, subsequent inputs will not pop up continuously. The suppression status is reset when the content returns to within 10,000 words.

A "Convert to TXT" button is added to the over-limit character prompt area, and users can manually reopen the confirmation pop-up window at any time.

## Components and Responsibilities

### `chat-inputbox.tsx`

- Recognize character cap crossing and IME status.
- Manage text snapshots to be converted, pop-up windows, conversion status and automatic prompt suppression status.
- Check task idle status and number of attachments.
- Call the TXT creation function with `uploadTaskFile()`.
- Reuse existing attachment appending, focus restoration and draft cleaning logic.

### `task-long-content.ts`

New pure function modules are added, including:

- Determine whether this content change should trigger an automatic conversion prompt.
- Generate `long-input-YYYYMMDD-HHmmss.txt` filename.
- Create UTF-8 `File` from complete text.Pure functions keep logic outside of browser state independently testable.

### `task-long-content-dialog.tsx`

Added a lightweight confirmation pop-up window that receives the number of characters, file name, conversion status and confirmation/cancel callbacks. During the upload, the button displays the processing status and locks the close operation.

### Existing upload link

Continue to use `task-file-upload.tsx` exported:

-`uploadTaskFile()`
-`TaskUploadFileTooLargeError`
-`MAX_TASK_UPLOAD_FILE_SIZE_LABEL`

The backend interface, attachment payload, and task message structures remain as they are.

## Status rules

- `content.length <= 10000`: Normal input, automatic prompt to reset the suppression status.
- `content.length > 10000` and crossing the boundary for the first time: Open a confirmation popup when uploading is available.
- `content.length > 10000` and the task is executing: record the pending prompt status and update the snapshot with the input, and open the pop-up window after returning to idle.
- User cancellation: retain the content and suppress automatic pop-ups in this round.
- User manually clicks "Convert to TXT": Ignores automatic prompt suppression and opens popup.
- Converting: lock input, confirm, cancel and repeat upload.
- Conversion successful: append attachments, clear content, close pop-up windows, and restore focus.
- Conversion failed: Keep the content and existing attachments, close the conversion status and display an error.

## Error handling

### Attachment is full

When the current message has 3 attachments, a prompt showing the limit on the number of existing attachments is displayed. The original text continues to be retained, and users can manually convert it again after removing the attachments.

### File exceeds 2MB

Inherit `TaskUploadFileTooLargeError` and existing localization hints. The original text remains.

### Network or upload failed

Show upload error, keep the original text and existing attachments. The confirmation pop-up window is restored to an operable state, and the user can try again or cancel.

### Component uninstallation or task switching

Protect asynchronous callbacks using existing mounted state. Upload results are only applied to the current task input box that initiated the conversion.

## Accessibility- The pop-up window uses the existing Dialog component of the project, and the title and description are semantically related to the content.
- The initial focus is on canceling operations to reduce the risk of false conversions.
- Express progress via button status and visible text during upload.
- The "Convert to TXT" entry uses a focusable button and provides complete Chinese and English labels.
- After the upload is completed, the focus returns to the dialog input box.

## Localization

Added to Chinese and English resources:

- Conversion of titles and descriptions for very long content.
- Generate file name and character number display.
- "Convert to TXT", confirm, cancel and convert Chinese copy.
- Conversion failed, attachment is full and additional explanation prompts.

## Test strategy

### Pure function testing

- 10000 and 10001 word boundaries.
- Unsuppression and reset after content reaches the upper limit.
- The UTF-8 files generated for Chinese, Emoji and newline content are consistent.
- Time file name format is stable.

### Component contract and regression testing

- Normal input and normal send behavior remains as is.
- Both plain text pasting and continued typing can trigger conversions.
- IME combination remains stable during input.
- After the user cancels, the original text will be kept intact, and the manual entry can be reinitiated.
- After successful upload, the original text will be cleared and the attachment will be displayed.
- The original text will be retained if the upload fails, the file exceeds 2MB, or there are more than 3 attachments.
- Delay prompt during task execution, triggered after idle time is restored.
- File pasting, drag-and-drop upload and manual upload processes remain current.
- After generating the attachment, click the Send button to wait for additional instructions from the user.

### Complete verification

```bash
cd frontend
pnpm lint
pnpm run build:online
```Connected to SaaS backend for manual acceptance of input, paste, cancel, retry, attachment deletion, additional notes, and send processes.

## Risk and Control- `chat-inputbox.tsx` has many states: the file creation logic and pop-up UI are separated into independent modules, and the main component only retains the arrangement state.
- User may be pasting several MB of text at a time: Use 2MB file limit on upload front, retain full text on failure.
- Pop-up windows may repeatedly interrupt input: automatically prompt when crossing the limit for the first time, suppress after canceling, and provide manual entry for over-limit areas.
- Content race during asynchronous upload: Lock input during conversion and apply success results based on task and text snapshots.