import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  startTask: readSource("../src/components/console/project/start-develop-task-dialog.tsx"),
  files: readSource("../src/components/console/project/files.tsx"),
};
const combinedSource = Object.values(sourceFiles).join("\n");
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Project startup tasks and file tree components use the consoleProject i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
  }

  assert.match(sourceFiles.startTask, /t\("consoleProject\.startTask\.title"\)/);
  assert.match(sourceFiles.startTask, /t\("consoleProject\.startTask\.contentTooLong"/);
  assert.match(sourceFiles.files, /t\("consoleProject\.files\.title"\)/);
  assert.match(sourceFiles.files, /t\("consoleProject\.files\.empty"\)/);
  assert.doesNotMatch(combinedSource, cjkPattern);
});

test("Project startup tasks and file tree components provide Chinese and English resources", () => {
  assert.equal(cn.consoleProject.startTask.title, en.consoleProject.startTask.title);
  assert.equal(en.consoleProject.startTask.title, "Start AI task");
  assert.equal(cn.consoleProject.startTask.advancedOptions, en.consoleProject.startTask.advancedOptions);
  assert.equal(en.consoleProject.startTask.advancedOptions, "Advanced options");
  assert.equal(cn.consoleProject.files.title, en.consoleProject.files.title);
  assert.equal(en.consoleProject.files.title, "Project files");
});
