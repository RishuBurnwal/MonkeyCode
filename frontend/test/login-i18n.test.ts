import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const loginSource = readFileSync(
  new URL("../src/pages/login.tsx", import.meta.url),
  "utf8",
);

test("The login page uses i18n translation key to render the main copy", () => {
  assert.match(loginSource, /useTranslation/);
  assert.match(loginSource, /t\("login\.title"\)/);
  assert.match(loginSource, /t\("login\.tabs\.user"\)/);
  assert.match(loginSource, /t\("login\.choices\.password"\)/);
  assert.match(loginSource, /t\("login\.choices\.google"\)/);
  assert.match(loginSource, /t\("login\.choices\.github"\)/);
  assert.match(loginSource, /t\("login\.toast\.missingCredentials"\)/);
});

test("The login page displays the overseas login entrance based on the server region=en", () => {
  assert.match(loginSource, /useAppRuntime/);
  assert.match(loginSource, /const isGlobalRegion = serverRegion === "global"/);
  assert.match(loginSource, /!IS_OFFLINE_EDITION && isGlobalRegion &&/);
});

test("Login page translation resources provide Chinese and English copywriting", () => {
  assert.equal(cn.login.title, en.login.title);
  assert.equal(en.login.title, "MonkeyCode AI Platform");
  assert.equal(en.login.tabs.manager, "Admin");
  assert.equal(cn.login.choices.google, en.login.choices.google);
  assert.equal(en.login.choices.google, "Google Sign-in");
  assert.equal(cn.login.toast.captchaFailed, en.login.toast.captchaFailed);
  assert.equal(en.login.toast.captchaFailed, "Captcha verification failed");
});
