import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/components/console/settings/hosts.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("Set the host page using consoleSettings hosts i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /consoleSettings\.hosts\./);
  assert.doesNotMatch(source, cjkPattern);
});

test("The setting host page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.hosts.title, en.consoleSettings.hosts.title);
  assert.equal(en.consoleSettings.hosts.title, "Development environment hosts");
  assert.equal(cn.consoleSettings.hosts.actions.bind, en.consoleSettings.hosts.actions.bind);
  assert.equal(en.consoleSettings.hosts.actions.bind, "Bind");
  assert.equal(cn.consoleSettings.hosts.remove.description, en.consoleSettings.hosts.remove.description);
  assert.equal(en.consoleSettings.hosts.remove.description, "Remove host \"{{name}}\"? This action cannot be undone.");
});
