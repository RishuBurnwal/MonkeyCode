import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const tasksSource = readFileSync(
  new URL("../src/pages/console/user/tasks.tsx", import.meta.url),
  "utf8",
);

test("The console tasks page uses i18n key to render the main copy", () => {
  assert.match(tasksSource, /useTranslation/);
  assert.match(tasksSource, /t\("consoleTasks\.title"\)/);
  assert.match(tasksSource, /t\("consoleTasks\.toast\.deleted"\)/);
  assert.match(tasksSource, /t\("consoleTasks\.hover\.taskName"\)/);
  assert.match(tasksSource, /t\("consoleTasks\.status\.processing"\)/);
  assert.match(tasksSource, /t\("consoleTasks\.dialog\.delete\.description"/);
  assert.match(tasksSource, /taskName:/);
});

test("console tasks translation resources provide Chinese and English copywriting", () => {
  assert.equal(cn.consoleTasks.title, en.consoleTasks.title);
  assert.equal(en.consoleTasks.title, "MonkeyCode AI Tasks");
  assert.equal(cn.consoleTasks.dialog.delete.confirming, en.consoleTasks.dialog.delete.confirming);
  assert.equal(en.consoleTasks.dialog.delete.confirming, "Deleting...");
  assert.equal(cn.consoleTasks.dialog.stop.description, en.consoleTasks.dialog.stop.description);
  assert.equal(en.consoleTasks.dialog.stop.description, "Stop task \"{{taskName}}\"? This action cannot be restored.");
});
