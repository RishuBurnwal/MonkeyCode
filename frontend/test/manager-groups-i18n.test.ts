import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/components/manager/team-groups-card.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("Member group cards use managerGroups i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("managerGroups\.title"\)/);
  assert.match(source, /t\("managerGroups\.actions\.add"\)/);
  assert.match(source, /t\("managerGroups\.dialogs\.delete\.description"/);
  assert.match(source, /t\("managerGroups\.members\.selectedMany"/);
  assert.doesNotMatch(source, cjkPattern);
});

test("Member group cards provide resources in Chinese and English", () => {
  assert.equal(cn.managerGroups.title, en.managerGroups.title);
  assert.equal(en.managerGroups.title, "Groups");
  assert.equal(cn.managerGroups.actions.add, en.managerGroups.actions.add);
  assert.equal(en.managerGroups.actions.add, "Add group");
  assert.equal(cn.managerGroups.dialogs.delete.confirm, en.managerGroups.dialogs.delete.confirm);
  assert.equal(en.managerGroups.dialogs.delete.confirm, "Delete");
  assert.equal(cn.managerShell.common.close, en.managerShell.common.close);
  assert.equal(en.managerShell.common.close, "Close");
});
