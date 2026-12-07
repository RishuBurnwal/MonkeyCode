# Preserve Task Model Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure that the sidebar startup task pop-up window still submits the model last selected by the user after the data is refreshed.

**Architecture:** Use `modelTouchedRef` to distinguish system default initialization from user manual selection, and separate model initialization from host and mirror default configurations. Synchronize the default model of the package when the user has not yet operated; keep the selection when the user's selection is valid; clear it and ask for a new selection when the selection is invalid.

**Tech Stack:** React 19, TypeScript, Node.js test, ESLint, Vite## Global Constraints

- Only modify the front-end tasks to create pop-up windows and corresponding tests.
- Backend API, database and task execution links remain unchanged.
- No additional runtime or test dependencies.

---

### Task 1: Add model selection to maintain regression testing

**Files:**
- Create: `frontend/test/create-default-task-dialog-model-selection.test.mjs`

**Interfaces:**
- Consumes: `CreateDefaultTaskDialog` source code contract.
- Produces: User touched tags, executable selection state rules, protected default initialization, and regression constraints for request fields.

- [ ] **Step 1: Write failing tests**The test should execute the model selection state rules and assert that: data refresh retains valid models after user selection; requires reselection when the selected model becomes invalid; clears touched when closed; requests submission of `selectedModelId`.

- [ ] **Step 2: Run test to confirm failure**

Run: `node --test test/create-default-task-dialog-model-selection.test.mjs`

Expected: FAIL, indicating that the source code is missing `modelTouchedRef`.- [ ] **Step 3: Submit failed test**```bash
git add frontend/test/create-default-task-dialog-model-selection.test.mjs
git commit -m "Add startup task model selection regression test"
```### Task 2: Protect user model selection**Files:**
- Modify: `frontend/src/components/console/task/create-default-task-dialog.tsx`
- Test: `frontend/test/create-default-task-dialog-model-selection.test.mjs`**Interfaces:**
- Consumes: `selectPreferredTaskModel(models, subscription)`.
- Produces: `handleModelChange(modelId: string)` and default model initialization protected by touched state.

- [ ] **Step 1: Add touched status and user selection callback**

Added `modelTouchedRef` and let `ModelSelect` use `handleModelChange` to set the user selection.

- [ ] **Step 2: Split default initialization**Removed model writing from `setDefaultConfig`, and added an effect: set the recommended model when the pop-up window is opened, the user has not yet operated, and the model list is ready.

- [ ] **Step 3: Reset life cycle state**

When the pop-up window is closed, set `modelTouchedRef.current` to `false` and clear `selectedModelId`.

- [ ] **Step 4: Run special tests**

Run: `node --test test/create-default-task-dialog-model-selection.test.mjs`

Expected: PASS.

- [ ] **Step 5: Run QA**

Run: `pnpm lint`

Expected: exit code 0.

Run: `pnpm run build:online`

Expected: exit code 0.

- [ ] **Step 6: Submit fix**```bash
git add frontend/src/components/console/task/create-default-task-dialog.tsx
git commit -m "Fix startup task model selection is overwritten"
```### Task 3: Start the manual acceptance environment

**Files:**
- Verify: `frontend/vite.config.ts`**Interfaces:**
- Consumes: `pnpm run dev:online`.
- Produces: SaaS manual acceptance preview address.

- [ ] **Step 1: Start the online mode development server**

Run: `pnpm run dev:online -- --host 0.0.0.0`

Expected: Vite outputs the local listening port.- [ ] **Step 2: Acceptance critical path**

Select a non-recommended model, wait more than 30 seconds before creating the task, and confirm that both the interface selection and the actual model of the task remain selected by the user.