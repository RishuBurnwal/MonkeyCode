import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/components/console/settings/settings-dialog.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("Set the pop-up shell using consoleSettings dialog i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /consoleSettings\.dialog\./);
  assert.match(source, /consoleSettings\.nav\./);
  assert.doesNotMatch(source, cjkPattern);
});

test("Set up a pop-up shell to provide Chinese and English resources", () => {
  assert.equal(cn.consoleSettings.dialog.title, en.consoleSettings.dialog.title);
  assert.equal(en.consoleSettings.dialog.title, "Settings");
  assert.equal(cn.consoleSettings.nav.identities, en.consoleSettings.nav.identities);
  assert.equal(en.consoleSettings.nav.identities, "Git identities");
  assert.equal(cn.consoleSettings.githubApp.successTitle, en.consoleSettings.githubApp.successTitle);
  assert.equal(en.consoleSettings.githubApp.successTitle, "GitHub App installed");
});
