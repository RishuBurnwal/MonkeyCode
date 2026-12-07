import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/components/console/settings/notifications.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("Set notification page using consoleSettings notifications i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /consoleSettings\.notifications\./);
  assert.doesNotMatch(source, cjkPattern);
});

test("The settings notification page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.notifications.title, en.consoleSettings.notifications.title);
  assert.equal(en.consoleSettings.notifications.title, "Notifications");
  assert.equal(cn.consoleSettings.notifications.actions.addReceiver, en.consoleSettings.notifications.actions.addReceiver);
  assert.equal(en.consoleSettings.notifications.actions.addReceiver, "Add receiver");
  assert.equal(cn.consoleSettings.notifications.remove.description, en.consoleSettings.notifications.remove.description);
  assert.equal(en.consoleSettings.notifications.remove.description, "Remove receiver \"{{name}}\"? This action cannot be undone.");
});
