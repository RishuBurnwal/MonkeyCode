import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/components/console/nav/nav-project.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("Project navigation uses navProject i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("navProject\.emptyProject"\)/);
  assert.match(source, /t\("navProject\.actions\.startTask"\)/);
  assert.match(source, /t\("navProject\.deleteTask\.title"\)/);
  assert.match(source, /t\("navProject\.stopTask\.title"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("Project navigation provides resources in Chinese and English", () => {
  assert.equal(cn.navProject.emptyProject, en.navProject.emptyProject);
  assert.equal(en.navProject.emptyProject, "Unlinked tasks");
  assert.equal(cn.navProject.actions.startTask, en.navProject.actions.startTask);
  assert.equal(en.navProject.actions.startTask, "Start task");
  assert.equal(cn.navProject.deleteTask.confirm, en.navProject.deleteTask.confirm);
  assert.equal(en.navProject.deleteTask.confirm, "Delete task");
});
