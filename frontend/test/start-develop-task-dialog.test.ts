import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dialogSource = readFileSync(
  new URL("../src/components/console/project/start-develop-task-dialog.tsx", import.meta.url),
  "utf8",
);

const createDefaultDialogSource = readFileSync(
  new URL("../src/components/console/task/create-default-task-dialog.tsx", import.meta.url),
  "utf8",
);

test("The project startup task pop-up window allows you to select a system image and submit the selected image", () => {
  assert.match(dialogSource, /selectedImageId/);
  assert.match(dialogSource, /setSelectedImageId\(selectImage\(images, true\)\)/);
  assert.match(dialogSource, /image_id: selectedImageId/);
  assert.match(dialogSource, /<Label>\{t\("consoleProject\.startTask\.image"\)\}<\/Label>/);
  assert.match(dialogSource, /<Select value=\{selectedImageId\} onValueChange=\{setSelectedImageId\}>/);
});

test("The project startup task pop-up window collapses the model host and system image to advanced options", () => {
  assert.match(dialogSource, /const \[advancedOptionsOpen, setAdvancedOptionsOpen\] = useState\(false\)/);
  assert.match(dialogSource, /<Collapsible[\s\S]*open=\{advancedOptionsOpen\}[\s\S]*onOpenChange=\{setAdvancedOptionsOpen\}/);
  assert.match(dialogSource, /t\("consoleProject\.startTask\.advancedOptions"\)/);

  const advancedContentMatch = dialogSource.match(/<CollapsibleContent[\s\S]*?<\/CollapsibleContent>/);
  assert.ok(advancedContentMatch, "advanced options content should be present");

  const advancedContent = advancedContentMatch[0];
  assert.match(advancedContent, /<Label>\{t\("consoleProject\.startTask\.model"\)\}<\/Label>/);
  assert.match(advancedContent, /<ModelSelect/);
  assert.match(advancedContent, /<Label>\{t\("consoleProject\.startTask\.host"\)\}<\/Label>/);
  assert.match(advancedContent, /<Select value=\{selectedHostId\} onValueChange=\{setSelectedHostId\}>/);
  assert.match(advancedContent, /<Label>\{t\("consoleProject\.startTask\.image"\)\}<\/Label>/);
  assert.match(advancedContent, /<Select value=\{selectedImageId\} onValueChange=\{setSelectedImageId\}>/);
});

test("The project startup task pop-up window requires that both the model host and the system image have values ​​before submission.", () => {
  assert.match(dialogSource, /if \(!selectedModelId\) \{[\s\S]*?toast\.error\(t\("consoleProject\.startTask\.toast\.modelRequired"\)\)/);
  assert.match(dialogSource, /if \(!selectedHostId\) \{[\s\S]*?toast\.error\(t\("consoleProject\.startTask\.toast\.hostRequired"\)\)/);
  assert.match(dialogSource, /if \(!selectedImageId\) \{[\s\S]*?toast\.error\(t\("consoleProject\.startTask\.toast\.imageRequired"\)\)/);
});

test("Project startup task pop-up window supports Skills in advanced options and submits selected items", () => {
  assert.match(dialogSource, /type DomainSkill/);
  assert.match(dialogSource, /defaultSkills/);
  assert.match(dialogSource, /ALL_SKILLS_TAG, TaskSkillSelector/);
  assert.match(dialogSource, /filterSelectableSkillIds/);
  assert.match(dialogSource, /apiRequest\("v1SkillsList"/);
  assert.match(dialogSource, /const \[selectedSkill, setSelectedSkill\] = useState<string\[\]>\(defaultSkills\)/);
  assert.match(dialogSource, /<TaskSkillSelector/);
  assert.match(dialogSource, /selectedSkills=\{selectedSkill\}/);
  assert.match(dialogSource, /skill_ids: selectedSkill/);
});

test("The startup task popup window will not make repeated requests when the skill list is empty.", () => {
  for (const source of [dialogSource, createDefaultDialogSource]) {
    assert.match(source, /const \[skillsLoaded, setSkillsLoaded\] = useState\(false\)/);
    assert.match(source, /if \(!skillsLoaded\) \{[\s\S]*?apiRequest\("v1SkillsList"/);
    assert.match(source, /setSkillList\(skills\)[\s\S]*?setSkillsLoaded\(true\)/);
    assert.doesNotMatch(source, /if \(skillList\.length === 0\) \{[\s\S]*?apiRequest\("v1SkillsList"/);
  }
});
