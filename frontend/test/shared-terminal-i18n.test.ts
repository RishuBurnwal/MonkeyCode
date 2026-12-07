import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/pages/shared-terminal.tsx", import.meta.url), "utf8");

test("Shared terminal page uses sharedTerminal i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("sharedTerminal\.status\.connecting"\)/);
  assert.match(source, /t\("sharedTerminal\.password\.title"\)/);
  assert.match(source, /t\("sharedTerminal\.theme\.label"\)/);
});

test("The shared terminal page provides resources in Chinese and English", () => {
  assert.equal(cn.sharedTerminal.status.connecting, en.sharedTerminal.status.connecting);
  assert.equal(en.sharedTerminal.status.connecting, "Connecting");
  assert.equal(cn.sharedTerminal.password.title, en.sharedTerminal.password.title);
  assert.equal(en.sharedTerminal.password.title, "Enter connection password");
});
