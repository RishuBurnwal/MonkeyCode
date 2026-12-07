import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const appSource = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const navSource = readFileSync(
  new URL("../src/components/manager/nav-teams.tsx", import.meta.url),
  "utf8",
);
const pageSource = readFileSync(
  new URL("../src/pages/console/manager/page.tsx", import.meta.url),
  "utf8",
);
const skillsSource = readFileSync(
  new URL("../src/pages/console/manager/skills.tsx", import.meta.url),
  "utf8",
);

test("Management background mounting Skills page routing and sidebar entry", () => {
  assert.match(appSource, /TeamManagerSkills/);
  assert.match(appSource, /path="skills"/);
  assert.match(navSource, /to="\/manager\/skills"/);
  assert.match(navSource, /managerShell\.nav\.skills/);
  assert.match(pageSource, /"\/manager\/skills"/);
  assert.match(pageSource, /t\("managerShell\.nav\.skills"\)/);
});

test("The input text is selected by default in the Add Skill dialog box and placed on the left side of the uploaded file.", () => {
  const tabsMatch = skillsSource.match(/<Tabs defaultValue="paste">[\s\S]*?<\/Tabs>/);
  assert.ok(tabsMatch, "Add Skill tabs should default to the text input tab");

  const tabsSource = tabsMatch[0];
  const inputTextIndex = tabsSource.indexOf('t("managerSkills.tabs.paste")');
  const uploadFileIndex = tabsSource.indexOf('t("managerSkills.tabs.upload")');

  assert.ok(inputTextIndex >= 0, "Add Skill tabs should show the paste tab");
  assert.ok(uploadFileIndex >= 0, "Add Skill tabs should show the upload tab");
  assert.ok(inputTextIndex < uploadFileIndex, "the paste tab should appear before the upload tab");
  assert.doesNotMatch(tabsSource, /Paste text/);
});

test("Add Skill dialog box does not display default parsing prompts", () => {
  assert.doesNotMatch(skillsSource, /Please select a file or paste the complete SKILL\.md contents/);
});

test("The Add Skill dialog box does not display a successful parsing prompt", () => {
  assert.doesNotMatch(skillsSource, /Successfully parsed/i);
});

test("The metadata form of the Add Skill dialog box can also be edited before entering content.", () => {
  const addDialogMatch = skillsSource.match(/function AddSkillDialog[\s\S]*?function EditSkillDialog/);
  assert.ok(addDialogMatch, "AddSkillDialog source should be present");

  const addDialogSource = addDialogMatch[0];
  const metaFormMatch = addDialogSource.match(/<SkillMetaForm[\s\S]*?\/>/);
  assert.ok(metaFormMatch, "AddSkillDialog should render SkillMetaForm");

  assert.doesNotMatch(metaFormMatch[0], /disabled=\{!formEnabled\}/);
  assert.match(addDialogSource, /<Button onClick=\{handleSubmit\} disabled=\{!formEnabled \|\| parsing\}>/);
});
