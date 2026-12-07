# Task Skills retrieval function design

## Background

Ordinary users select the required Skills through the Skills selection pop-up window when creating a task. As the number of skills increases, it is difficult to quickly locate the target Skill only by switching labels and scrolling the list, corresponding to GitHub Issue #763.

## Scope

- Add a search box to the shared task Skills selection pop-up window.
- The three entrances for task input, default task creation and project start development are unified and effective.
- Instantly filter currently loaded Skills when entering keywords.
- Retrieval covers Skill name, description and tags.
- Search ignores case, and ignores leading and trailing spaces of keywords.
- The search results intersect with the currently selected tag.
- Clear the keywords after closing the pop-up window, and display the complete list under the current label when opening it again.
- Display a separate empty result prompt when there are no matches.

## Solution

The three task entries continue to obtain Skills through the existing `v1SkillsList` API and pass the data to the shared `TaskSkillSelector`. A new search keyword status is added inside the selector, and `skills` is filtered based on the keywords and current tags during the rendering phase. There is no need to add a new API or modify the caller's data structure.

The search box is placed above the popup tab bar, using the project's existing `Input` and search icons. Each tab page renders the same keyword filtering results; when there is no match for the current tab, "No matching Skill found" is displayed.

The existing behaviors of selecting skills, switching labels, and force-delivering skills remain unchanged. Searches do not modify, sort, or persist skill data, or trigger additional network requests. Clear the internal search status when closing the pop-up window.

## Data matching

The following fields for each Skill are combined to participate in inclusion matching:

-`name`
-`description`
-`tags`

Keywords and candidate fields are uniformly removed from case differences, and leading and trailing spaces are removed from keywords at the same time. Empty fields are treated as empty strings. Skills are displayed only when the search conditions and tag conditions are met at the same time.

## Copywriting

Add Chinese and English copywriting in `taskWorkflow.skill`:

- Search box placeholder copy
- Search no results prompt

## Acceptance criteria

- Ordinary users can see the search box at three entrances: task input, default task creation, and project start development.
- Enter any fragment of the name, description or tag to find the corresponding skill.
- English field searches are not case-sensitive.
- The search results also meet the current label filter conditions.
- Restore the complete list and original order under the current label after clearing keywords.
- After closing and reopening the pop-up window, the search keyword is empty.
- Display empty search results when there are no matches.
- Select, deselect, default Skill and force-delivered Skill behaviors remain unchanged.
- Pop-up windows can be used normally on both desktop and mobile terminals.
- `pnpm lint` and `pnpm run build:online` pass.