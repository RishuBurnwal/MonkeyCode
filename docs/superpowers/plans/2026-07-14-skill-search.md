# Task Skills retrieval function implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an instant retrieval function to the shared Skills selection pop-up window used by ordinary users when creating tasks.

**Architecture:** Save search keywords within shared `TaskSkillSelector` and add name, description and tag matches before existing tag filtering. The three callers continue to be responsible for loading and selecting Skills without modifying the API, caller interface, or persistent data.

**Technology stack:** React, TypeScript, Vite, existing UI components of the project, react-i18next.

## Global constraints- Search covers Skill name, description and tags.
- Search ignores capitalization and leading and trailing spaces of keywords.
- The search results are intersected with the current tag and the original order is maintained.
- Clear the search keywords when closing the pop-up window.
- Maintain the existing behavior of default skills, force-delivered skills, and selected states.
- No new dependencies and backend APIs will be added.
- The project does not have front-end unit test scripts and has been verified by manual preview of `pnpm lint`, `pnpm run build:online` and three entrances.
- `git commit` will not be executed until the user explicitly issues a submission instruction.

---

### Task 1: Implement shared Skills selector retrieval**File:**
- Modification: `frontend/src/components/console/task/task-skill-selector.tsx`
- Modification: `frontend/src/i18n/resources/cn.ts`
- Modification: `frontend/src/i18n/resources/en.ts`

**Interface:**
- Use existing `TaskSkillSelectorProps.skills: SkillForPicker[]`.
- Keep the external interface of `TaskSkillSelectorProps` unchanged.
- Output component internal `searchQuery: string` status and `matchesSearch(skill): boolean` judgment.

- [x] **Step 1: Add search state, normalize and turn off cleanup**

Add internal status to `TaskSkillSelector` and clear keywords when `open` becomes `false`:```tsx
const [searchQuery, setSearchQuery] = useState("")
const normalizedSearchQuery = searchQuery.trim().toLowerCase()

useEffect(() => {
  if (!open) {
    setSearchQuery("")
  }
}, [open])```- [x] **Step 2: Add name, description and tag matching functions**

Empty keywords match all Skills; when there are keywords, the three user-visible fields are included and matched:```tsx
const matchesSearch = (skill: SkillForPicker) => {
  if (!normalizedSearchQuery) {
    return true
  }

  return [skill.name || "", skill.description || "", ...(skill.tags || [])]
    .some((value) => value.toLowerCase().includes(normalizedSearchQuery))
}
```- [x] **Step 3: Add a search box above the tab bar**Import existing `Input` and `IconSearch`, rendering inside `Tabs`, before the tab bar:```tsx
<div className="relative mb-2">
  <IconSearch className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
  <Input
    value={searchQuery}
    onChange={(event) => setSearchQuery(event.target.value)}
    placeholder={t("taskWorkflow.skill.searchPlaceholder")}
    aria-label={t("taskWorkflow.skill.searchPlaceholder")}
    className="h-11 pl-8 md:h-8"
  />
</div>
```- [x] **Step 4: Combine search and tag criteria and display empty results**Each tab page first excludes the forced delivery of Skills, and then applies the search and tag conditions in sequence. Display independent copy when the result is empty:```tsx
const visibleSkills = skills
  .filter((skill) => !skill.is_force_delivery)
  .filter(matchesSearch)
  .filter((skill) => tag === ALL_SKILLS_TAG || (skill.tags || []).includes(tag))

return visibleSkills.length > 0 ? (
  visibleSkills.map((skill) => (
    <SkillItem
      key={skill.id}
      skill={skill}
      selectedSkills={selectedSkills}
      onSkillChange={onSkillChange}
    />
  ))
) : (
  <div role="status" className="px-3 py-6 text-center text-sm text-muted-foreground">
    {t("taskWorkflow.skill.searchEmpty")}
  </div>
)
```- [x] **Step 5: Add Chinese and English copy**

Added in `taskWorkflow.skill`:```ts
searchPlaceholder: "Search Skill name, description or tag",
searchEmpty: "No matching Skill found",
``````ts
searchPlaceholder: "Search Skill names, descriptions, or tags",
searchEmpty: "No matching Skills found",
```### Task 2: Remove wrong entry changes

**File:**
- Modification: `frontend/src/pages/console/manager/skills.tsx`
- Modification: `frontend/src/i18n/resources/cn.ts`
- Modification: `frontend/src/i18n/resources/en.ts`

**Interface:**
- Restore `TeamManagerSkills` using original `skills` list.
- Remove the `managerSkills.search` copy and keep other existing content in the same file.

- [x] **Step 1: Remove team admin page search UI and filtering logic**

Remove the newly added `Search`, `Input`, `searchQuery`, `normalizedSearchQuery`, `filteredSkills` and search empty result branches in this branch, and restore:```tsx
{skills.map((skill) => (
  <Card key={skill.id}>
```- [x] **Step 2: Remove Team Management Search Copy**Remove the `search` object newly added in this branch from the Chinese and English `managerSkills` objects, and other keys remain unchanged.

### Task 3: Static verification and manual preview

**File:**
- Verification: `frontend/src/components/console/task/task-skill-selector.tsx`
- Verification: `frontend/src/i18n/resources/cn.ts`
- Verification: `frontend/src/i18n/resources/en.ts`

- [x] **Step 1: Check patch format**

Execution:```bash
git diff --check
```Expected: Exit code 0, no blank errors.

- [x] **Step 2: Run lint**

Execution:```bash
pnpmlint
```Expected: ESLint exit code 0.

- [x] **Step 3: Run the online build**

Execution:```bash
pnpm run build:online
```Expected: TypeScript and Vite builds successfully with exit code 0.

- [x] **Step 4: Manually preview three entrances**

Reuse online preview and verify:- Search boxes are shown for task entry, default task creation and project start development.
- Names, descriptions and tags can match, and the English case results are consistent.
- The search results are intersected with the current tag, and the keywords are cleared to restore the original order.
- Empty results are displayed if there are no matches, and the keywords are empty after closing and reopening.
- Skill selection, deselection, default Skill, and force-delivered Skill behaviors remain unchanged.
- Desktop and mobile layouts available.

- [x] **Step 5: Wait for user to submit instructions**

Keep feature files, design documents, and implementation plans uncommitted. After the user test passes and the submission is clearly required, the submission will be carried out according to the Chinese submission specifications.