import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/pages/console/user/terminal.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("The console terminal page uses consoleTerminal i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("consoleTerminal\.actions\.reconnect"\)/);
  assert.match(source, /t\("consoleTerminal\.assist\.copyText"/);
  assert.match(source, /t\("consoleTerminal\.alerts\.hostConnectionFailed"\)/);
  assert.match(source, /t\("sharedTerminal\.theme\.label"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The console terminal page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleTerminal.actions.remoteAssist, en.consoleTerminal.actions.remoteAssist);
  assert.equal(en.consoleTerminal.actions.remoteAssist, "Remote assistance");
  assert.equal(cn.consoleTerminal.assist.copyConnection, en.consoleTerminal.assist.copyConnection);
  assert.equal(en.consoleTerminal.assist.copyConnection, "Copy connection info");
  assert.equal(cn.consoleTerminal.alerts.hostConnectionFailed, en.consoleTerminal.alerts.hostConnectionFailed);
  assert.equal(en.consoleTerminal.alerts.hostConnectionFailed, "Unable to connect to host");
});
