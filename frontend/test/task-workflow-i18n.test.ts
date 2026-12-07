import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  taskInput: readSource("../src/components/console/task/task-input.tsx"),
  taskActions: readSource("../src/components/console/task/task-actions-dropdown.tsx"),
  modelSelect: readSource("../src/components/console/task/model-select.tsx"),
  skillSelector: readSource("../src/components/console/task/task-skill-selector.tsx"),
  pluginSelector: readSource("../src/components/console/task/task-plugin-selector.tsx"),
  concurrentLimit: readSource("../src/components/console/task/task-concurrent-limit-dialog.tsx"),
  voiceInput: readSource("../src/components/console/task/voice-input-button.tsx"),
  createDefaultTaskDialog: readSource("../src/components/console/task/create-default-task-dialog.tsx"),
};

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Task workflow shared components use taskWorkflow i18n key", () => {
  assert.match(sourceFiles.taskInput, /useTranslation/);
  assert.match(sourceFiles.taskInput, /t\("taskWorkflow\.input\.placeholder"\)/);
  assert.match(sourceFiles.taskInput, /t\("taskWorkflow\.repo\.myRepositories"\)/);
  assert.match(sourceFiles.taskInput, /t\("taskWorkflow\.dialog\.params\.title"\)/);
  assert.match(sourceFiles.taskInput, /t\("taskWorkflow\.toast\.taskStarted"\)/);
  assert.match(sourceFiles.taskInput, /overCount:/);

  assert.match(sourceFiles.taskActions, /t\("taskWorkflow\.actions\.rename"\)/);
  assert.match(sourceFiles.taskActions, /t\("taskWorkflow\.actions\.stop"\)/);
  assert.match(sourceFiles.taskActions, /t\("taskWorkflow\.actions\.delete"\)/);
  assert.match(sourceFiles.taskActions, /t\("taskWorkflow\.rename\.title"\)/);

  assert.match(sourceFiles.modelSelect, /t\("taskWorkflow\.model\.basic"\)/);
  assert.match(sourceFiles.modelSelect, /t\("taskWorkflow\.model\.recommended"\)/);

  assert.match(sourceFiles.skillSelector, /t\("taskWorkflow\.skill\.label"\)/);
  assert.match(sourceFiles.pluginSelector, /t\("taskWorkflow\.plugin\.empty"\)/);
  assert.match(sourceFiles.concurrentLimit, /t\("taskWorkflow\.concurrentLimit\.title"\)/);
  assert.match(sourceFiles.voiceInput, /t\("taskWorkflow\.voice\.recording"\)/);

  assert.match(sourceFiles.createDefaultTaskDialog, /useTranslation/);
  assert.match(sourceFiles.createDefaultTaskDialog, /ALL_SKILLS_TAG/);
  assert.match(sourceFiles.createDefaultTaskDialog, /t\("taskWorkflow\.dialog\.create\.title"\)/);
  assert.match(sourceFiles.createDefaultTaskDialog, /t\("taskWorkflow\.dialog\.params\.advancedOptions"\)/);
  assert.match(sourceFiles.createDefaultTaskDialog, /t\("taskWorkflow\.toast\.zipSelected"\)/);
});

test("Task workflow sharing components provide Chinese and English resources", () => {
  assert.equal(cn.taskWorkflow.input.execute, en.taskWorkflow.input.execute);
  assert.equal(en.taskWorkflow.input.execute, "Run");
  assert.equal(cn.taskWorkflow.repo.myRepositories, en.taskWorkflow.repo.myRepositories);
  assert.equal(en.taskWorkflow.repo.myRepositories, "My repositories");
  assert.equal(cn.taskWorkflow.model.basic, en.taskWorkflow.model.basic);
  assert.equal(en.taskWorkflow.model.basic, "Basic model");
  assert.equal(cn.taskWorkflow.concurrentLimit.title, en.taskWorkflow.concurrentLimit.title);
  assert.equal(en.taskWorkflow.concurrentLimit.title, "Concurrent task limit reached");
  assert.equal(cn.taskWorkflow.voice.recording, en.taskWorkflow.voice.recording);
  assert.equal(en.taskWorkflow.voice.recording, "Recording");
  assert.equal(cn.taskWorkflow.dialog.create.title, en.taskWorkflow.dialog.create.title);
  assert.equal(en.taskWorkflow.dialog.create.title, "Create task");
  assert.equal(cn.taskWorkflow.dialog.params.advancedOptions, en.taskWorkflow.dialog.params.advancedOptions);
  assert.equal(en.taskWorkflow.dialog.params.advancedOptions, "Advanced options");
  assert.equal(cn.taskWorkflow.actions.stop, en.taskWorkflow.actions.stop);
  assert.equal(en.taskWorkflow.actions.stop, "Stop");
  assert.equal(cn.taskWorkflow.actions.delete, en.taskWorkflow.actions.delete);
  assert.equal(en.taskWorkflow.actions.delete, "Delete");
});

test("The recommended standard of the model selection box is calculated based on the weight of the model of the same level.", () => {
  assert.match(sourceFiles.modelSelect, /recommendedModelKeys/);
  assert.match(sourceFiles.modelSelect, /getBuiltinModelName\(model\.model\) === option\.model/);
  assert.match(sourceFiles.modelSelect, /\(right\.weight \|\| 0\) - \(left\.weight \|\| 0\)/);
  assert.doesNotMatch(sourceFiles.modelSelect, /qwen3\.5-plus|qwen3\.6-plus|gpt-5\.5/);
});
