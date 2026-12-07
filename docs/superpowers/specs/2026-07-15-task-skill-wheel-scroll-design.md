# Start task skill list scroll wheel repair design

## Background

Skill selectors in project "Create Task" and "Launch AI Task" popups use Radix Dialog and Popover. Dialog locks page scrolling in a modal manner, and PopoverContent is mounted outside DialogContent through Portal. When the mouse is in the skill list, Dialog's scroll lock will intercept the scroll wheel event, resulting in skills beyond the visible area being unable to be browsed through the mouse scroll wheel.

Related Issue: #875.

## Scope

- Fixed skill list wheel behavior in "Create Mission" and "Launch AI Mission" popups.
- Maintain the existing interaction of the skill selector on the mission home page.
- Maintain skill search, tag filtering, check status, closing behavior and mobile layout.

## SolutionAdd optional `enableWheelScrollFallback` attribute to share `TaskSkillSelector`. Enable this property in `CreateDefaultTaskDialog` and `StartDevelopTaskDialog`, and `TaskInput` on the task home page maintains the default behavior. The fallback logic tracks the stable `PopoverContent` DOM node through the callback ref and registers the native `wheel` listener for `{ passive: false }` at that node. After the event reaches the container, locate the currently active `TabsContent` skill list from the event target and proactively update its `scrollTop`. Clean up the listener when the floating layer is closed, the node changes, or the component is uninstalled.The scrolling distance is converted according to the browser `WheelEvent.deltaMode`: the pixel mode uses `deltaY` directly, the line mode is converted according to 16 pixels, and the page mode is converted according to the visible height of the list. The handler only intercepts vertical scroll wheel events from the active skill list; horizontal gestures and zoom gestures with `Ctrl` retain browser default handling. Vertical scrolling calls `preventDefault()` to avoid the overlay of browser native scrolling and manual scrolling.This solution preserves the focus, close, and external click behavior of the existing non-modal Popover, while limiting the fallback logic to the entry. The scroll wheel implementation does not modify the rendering structure of `skillTags.map()` and `TabsContent`, so the search filtering and empty result display with PR #874 can be automatically merged in any order. The original `modal` solution is removed because the `RemoveScroll` affected listener of the outer Dialog will still cancel the native scrolling of the Portal area first.

##Interaction1. The user opens the "Create Task" or "Start AI Task" pop-up window and expands the skill selector.
2. The user opens the skill selector.
3. After the initial "All" category completes the Portal mounting, the container listener is immediately available without switching categories first.
4. When the mouse or trackpad is located in the skill list area, the list can be scrolled vertically.
5. When clicking other controls such as the model and host, the skill list is closed and the target control responds to this click.
6. After closing the skill selector, the focus behavior remains as it is.
7. Search, tab switching and skill selection continue to use existing state logic.

## Verify- Verified mouse wheel and trackpad vertical scrolling in "Create Task" and "Launch AI Task" popups.
- Verify that you can scroll directly when first opening and keeping the "All" category.
- Verify that you can still scroll after switching to categories such as "Front End", and you can still scroll after switching back to "All".
- Verify scroll wheel increment conversion for pixels, lines and pages.
- Clicking other form controls for the first time after the verification list is opened can still be operated directly.
- Verify search, label switching, skill check and search word cleaning after closing.
- Verified that purely horizontal trackpad gestures and `Ctrl+Scrollwheel` do not trigger vertical scrolling of the skill list.- Verify that the `TaskInput` skill selector behavior on the home page of the mission remains normal. - Build a temporary combined version based on PR #871, PR #874 and Issue #875 to uniformly verify copy, search and wheel functions.
- Use a three-way merge check to confirm that PR #874 and Issue #875 have no text conflicts.
- Execute `pnpm lint`.
- Execute `pnpm run build:online`.