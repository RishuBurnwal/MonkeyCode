# Start task skill list wheel repair implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the skill list in the "Create Task" and "Start AI Task" pop-ups support vertical scrolling with the mouse wheel and trackpad.**Architecture:** Shared `TaskSkillSelector` receives the optional `enableWheelScrollFallback` attribute. The "Create Task" and "Start AI Task" entries enable scroll wheel rollback and track the stable `PopoverContent` node in the Portal through the callback ref. The native `wheel` listener on the container locates the active skill list from the event target and updates actively `scrollTop` after conversion from `deltaMode`; this implementation avoids the `TabsContent` rendering structure modified by PR #874. Standalone temporary worktree combines PR #871, PR #874, and Issue #875 for unified builds and previews.

**Tech Stack:** React 19, TypeScript, Radix UI, Node.js test runner, Vite.

## Global Constraints- The scope of the repair is limited to the "Create Task" and "Start AI Task" entries.
- Maintain search, tag filtering, skill check and other task entry behaviors.
- PR #874 and Issue #875 do not create text conflicts when merged in any order.
- Vertical scroll wheel rollback does not handle purely horizontal gestures and `Ctrl+Scrollwheel`.
- Execute `pnpm lint` and `pnpm run build:online`.
- Complete SaaS preview and user acceptance before submitting code.

---### Task 1: Update entry scope regression test**Files:**
- Modify: `frontend/test/task-skill-selector-wheel.test.mjs`
- Read: `frontend/src/components/console/task/task-skill-selector.tsx`
- Read: `frontend/src/components/console/project/start-develop-task-dialog.tsx`
- Read: `frontend/src/components/console/task/task-input.tsx`
- Read: `frontend/src/components/console/task/create-default-task-dialog.tsx`**Interfaces:**
- Consumes: `TaskSkillSelectorProps` and three existing call entries.
- Produces: Source code constraints for `enableWheelScrollFallback?: boolean`, scroll wheel increment conversion and two pop-up window entry enable ranges.

- [x] **Step 1: Write failing tests**```typescript
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";function readSource(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const selector = readSource("../src/components/console/task/task-skill-selector.tsx");
const startTask = readSource("../src/components/console/project/start-develop-task-dialog.tsx");
const taskInput = readSource("../src/components/console/task/task-input.tsx");
const defaultTask = readSource("../src/components/console/task/create-default-task-dialog.tsx");

function taskSkillSelectorTags(source) {
  return source.match(/<TaskSkillSelector\b[^>]*\/>/gs) ?? [];
}test("Start task skill selector and enable wheel rollback", () => {
  assert.match(selector, /enableWheelScrollFallback\?: boolean/);
  assert.match(selector, /addEventListener\("wheel", handleSkillListWheel, \{ passive: false \}\)/);
  assert.match(selector, /event\.preventDefault\(\)/);
  assert.match(selector, /removeEventListener\("wheel", handleSkillListWheel\)/);
  assert.match(selector, /setPopoverContentElement/);
  assert.match(selector, /activeSkillList\.scrollTop \+= getWheelScrollDelta/);
  assert.match(selector, /ref=\{setPopoverContentElement\}/);
  assert.match(selector, /closest<HTMLDivElement>\(ACTIVE_SKILL_LIST_SELECTOR\)/);
  assert.match(selector, /event\.ctrlKey/);
  assert.match(selector, /Math\.abs\(event\.deltaY\) <= Math\.abs\(event\.deltaX\)/);
  assert.doesNotMatch(selector, /ref=\{tag === activeSkillTag/);
  assert.doesNotMatch(selector, /<Popover modal=/);assert.equal(
    taskSkillSelectorTags(startTask).some((tag) => /\benableWheelScrollFallback\b/.test(tag)),
    true,
  );
});test("When the scroll wheel returns, press deltaMode to convert the scrolling distance", () => {
  const getWheelScrollDelta = loadWheelScrollDelta();assert.equal(getWheelScrollDelta(24, 0, 300), 24);
  assert.equal(getWheelScrollDelta(3, 1, 300), 48);
  assert.equal(getWheelScrollDelta(2, 2, 300), 600);
  assert.equal(getWheelScrollDelta(-2, 1, 300), -32);
});

test("Other task entries maintain the default Popover behavior", () => {
  assert.equal(
    taskSkillSelectorTags(defaultTask).some((tag) => /\benableWheelScrollFallback\b/.test(tag)),
    true,
  );
  assert.equal(
    taskSkillSelectorTags(taskInput).some((tag) => /\benableWheelScrollFallback\b/.test(tag)),
    false,
  );
});```- [x] **Step 2: Run the test and confirm failure**

Run: `node --test test/task-skill-selector-wheel.test.mjs`

Expected: The first test failed because the active `TabsContent` ref was still used.

### Task 2: Enable wheel rollback for two pop-up window entries**Files:**
- Modify: `frontend/src/components/console/task/task-skill-selector.tsx:29-40,108-140,182-223,267-286`
- Modify: `frontend/src/components/console/project/start-develop-task-dialog.tsx:456-466`
- Modify: `frontend/src/components/console/task/create-default-task-dialog.tsx:575-585`
- Test: `frontend/test/task-skill-selector-wheel.test.mjs`

**Interfaces:**
- Consumes: Browser native `WheelEvent`, `WheelEvent.deltaMode` and non-passive event listeners.
- Produces: `TaskSkillSelectorProps.enableWheelScrollFallback?: boolean`, a stable Popover container listener, with this property enabled for both pop-up window entries.- [x] **Step 1: Remove modal solution and add wheel rollback property**```tsx
interface TaskSkillSelectorProps {
  enableWheelScrollFallback?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedSkills: string[]
  skills: SkillForPicker[]
  skillTags: string[]
  activeSkillTag: string
  onActiveSkillTagChange: (tag: string) => void
  onSkillChange: (skillId: string, checked: boolean) => void
  triggerClassName?: string
  labelClassName?: string
}

export function TaskSkillSelector({
  enableWheelScrollFallback,
  open,
  onOpenChange,
  selectedSkills,
  skills,
  skillTags,
  activeSkillTag,
  onActiveSkillTagChange,
  onSkillChange,
  triggerClassName,
  labelClassName,
}: TaskSkillSelectorProps) {
  const { t } = useTranslation()
}```- [x] **Step 2: Actively scroll the skill list via a non-passive native listener on the Popover container**```tsx
const DOM_DELTA_LINE = 1
const DOM_DELTA_PAGE = 2
const WHEEL_LINE_HEIGHT = 16

function getWheelScrollDelta(deltaY: number, deltaMode: number, pageHeight: number) {
  if (deltaMode === DOM_DELTA_LINE) return deltaY * WHEEL_LINE_HEIGHT
  if (deltaMode === DOM_DELTA_PAGE) return deltaY * pageHeight
  return deltaY
}

const ACTIVE_SKILL_LIST_SELECTOR = '[role="tabpanel"][data-state="active"]'

const [popoverContentElement, setPopoverContentElement] = useState<HTMLDivElement | null>(null)

useEffect(() => {
  if (!enableWheelScrollFallback || !open || !popoverContentElement) returnconst handleSkillListWheel = (event: WheelEvent) => {
    if (
      event.ctrlKey ||
      event.deltaY === 0 ||
      Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
      !(event.target instanceof Element)
    ) {
      return
    }

    const activeSkillList = event.target.closest<HTMLDivElement>(ACTIVE_SKILL_LIST_SELECTOR)
    if (!activeSkillList || !popoverContentElement.contains(activeSkillList)) return

    event.preventDefault()
    activeSkillList.scrollTop += getWheelScrollDelta(
      event.deltaY,
      event.deltaMode,
      activeSkillList.clientHeight
    )
  }

  popoverContentElement.addEventListener("wheel", handleSkillListWheel, { passive: false })

  return () => popoverContentElement.removeEventListener("wheel", handleSkillListWheel)
}, [enableWheelScrollFallback, open, popoverContentElement])<PopoverContent
  ref={setPopoverContentElement}
  className="flex max-h-[min(24rem,var(--radix-popover-content-available-height))] w-[90vw] max-w-xl flex-col overflow-hidden p-2"
  align="start"
>
```- [x] **Step 3: Enable in both pop-up window entrances**```tsx
<TaskSkillSelector
  enableWheelScrollFallback
  open={skillPopoverOpen}
  onOpenChange={setSkillPopoverOpen}
  selectedSkills={selectedSkill}
  skills={skillList}
  skillTags={skillTags}
  activeSkillTag={activeSkillTag}
  onActiveSkillTagChange={setActiveSkillTag}
  onSkillChange={handleSkillChange}
  triggerClassName="w-full justify-start rounded-md"
/>
```Also add `enableWheelScrollFallback` to the existing `TaskSkillSelector` call of `CreateDefaultTaskDialog`, and keep the `TaskInput` call without passing this attribute.

- [x] **Step 4: Run regression tests**

Run: `node --test test/task-skill-selector-wheel.test.mjs`Expected: 3 tests pass.

- [x] **Step 5: Verify three-way automatic merge with PR #874**

Run: Execute `git merge-tree` using the current `main`, PR #874 head, and a temporary tree containing the Issue #875 working tree patch.

Expected: `task-skill-selector.tsx` automatically merges and does not output conflict markers.

- [x] **Step 6: Run static checks and online build**

Run: `pnpm lint`

Expected: exit code 0.

Run: `pnpm run build:online`

Expected: TypeScript and Vite built successfully, exit code 0.

- [x] **Step 7: Build a temporary combined version of the three changes**

Based on the latest `main` in the independent temporary worktree, apply PR #871, PR #874 and the current Issue #875 patches in sequence. This worktree is only used for combination verification and does not change the current feature branch, index and work tree.

Run: `pnpm lint` and `pnpm run build:online`Expected: The three changes are automatically combined, and both static checking and building are completed with exit code 0.

- [x] **Step 8: Start combined version SaaS preview and manual verification**

Run: `TARGET=https://monkeycode-ai.com pnpm dev:online`

Expected: The yellow prompt copy function is normal; skill search, empty results and closing cleanup are normal; the "Create Task" and "Start AI Task" skill lists support vertical scrolling of the mouse wheel and trackpad; the behavior of the task homepage remains normal.- [x] **Step 9: Submit after user acceptance**```bash
git add docs/superpowers/specs/2026-07-15-task-skill-wheel-scroll-design.md docs/superpowers/plans/2026-07-15-task-skill-wheel-scroll.md frontend/test/task-skill-selector-wheel.test.mjs frontend/src/components/console/task/task-skill-selector.tsx frontend/src/components/console/project/start-develop-task-dialog.tsx frontend/src/components/console/task/create-default-task-dialog.tsx
git commit -m "Fix the failure of the scroll wheel in the startup task skill list"
```