# Task skill pop-up window horizontal overflow repair design

## Background

The "Skills, Terminal, File, Preview, Release" entrances are provided in the upper right corner of the task details page. After clicking "Skills", `TaskSkillsUpdateDialog` displays the optional skills for the current mission. When there are a large number of skill labels, the pop-up window content will break through the right border of the white pop-up window, causing the description, label bar, skill list, and bottom buttons to extend into the mask area.

## Root cause

`DialogContent` uses CSS Grid. The skill selection area is its direct Grid child, and by default `min-width: auto` will use the minimum width of the internal content to participate in Grid track calculations.

`TabsList` in `TaskSkillPickerBody` inherits the general style `inline-flex w-fit`, and the label item uses `whitespace-nowrap`. A large number of tags form a large minimum content width, which ultimately stretches the Dialog's Grid track. The popup frame is still bounded by `sm:max-w-xl`, so the Grid content, title area, and Footer visually overflow to the right.

## Repair scope

- Release the minimum content width on the direct container of `TaskSkillsUpdateDialog`'s skill area, and limit the content to be within the popup width.
- Add shrinkable width constraints on `TaskSkillPickerBody` root node and label row.
- Use the parent container's available width for `TabsList` in this selector, preserving existing horizontal scrolling behavior.
- Keep the default styles of universal `Dialog` and universal `TabsList` unchanged, and control the scope of the return of the whole site.
- Keep skill loading, searching, tag filtering, selecting, saving and wheel behavior unchanged.

## Layout behavior

- The pop-up window width continues to use `sm:max-w-xl`.
- Title and description wrap normally within the width of the popup window.
- Labels remain displayed in a single line and scroll horizontally within the tab bar when the available width is exceeded.
- Left and right tab scroll buttons remain visible and available.
- Skill list maintains fixed height and vertical scrolling.
- The Footer is always located in the lower right corner of the pop-up window.
- Pop-ups in narrow screens continue to use `max-w-[calc(100%-2rem)]`.

## Regression testing

- Added source code regression testing for skill pop-up window width constraints, covering key layout classes of direct Grid children, selector root nodes, label rows and label lists.
- Run existing task skill search and scroll wheel tests to confirm that the interaction behavior remains stable.
- Run front-end ESLint.
- Run TypeScript and Vite online builds.

## Independent environment verification

- Create independent worktree and fix branches from latest `origin/main`.
- Install or reuse pnpm dependencies in a separate worktree and complete testing and building.
- Start the Vite development server using a dedicated port.
- Open the task details page through the platform preview address and click "Skills" in the upper right corner.
- Validate popup borders, horizontal label scrolling, vertical skill scrolling and Footer position using data containing a large number of skill labels.
- Check desktop widescreen and narrowscreen layout separately.

## Acceptance criteria

- All visible content of the pop-up window is located within the white pop-up window boundary.
- A large number of tags will not change the pop-up frame width.
- Tab side scroll and left and right scroll buttons work fine.
- Skill list vertical scrolling, searching, filtering, selecting and saving work properly.
- There is no horizontal overflow in both desktop and narrow screen layouts.
- Directed tests, ESLint and online build all passed.