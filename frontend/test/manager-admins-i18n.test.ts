import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/pages/console/manager/manager.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("The administrator management page uses managerAdmins i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("managerAdmins\.title"\)/);
  assert.match(source, /t\("managerAdmins\.actions\.add"\)/);
  assert.match(source, /t\("managerAdmins\.dialogs\.add\.title"\)/);
  assert.match(source, /t\("managerAdmins\.dialogs\.resetPassword\.offlineDescription"/);
  assert.match(source, /t\("managerAdmins\.toast\.resetEmailSent"/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The administrator management page provides resources in Chinese and English", () => {
  assert.equal(cn.managerAdmins.title, en.managerAdmins.title);
  assert.equal(en.managerAdmins.title, "Admins");
  assert.equal(cn.managerAdmins.actions.add, en.managerAdmins.actions.add);
  assert.equal(en.managerAdmins.actions.add, "Add admin");
  assert.equal(cn.managerAdmins.dialogs.resetPassword.confirm, en.managerAdmins.dialogs.resetPassword.confirm);
  assert.equal(en.managerAdmins.dialogs.resetPassword.confirm, "Reset password");
});
