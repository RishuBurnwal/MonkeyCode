import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/components/welcome/terminal-native-page.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("Terminal style welcome page uses terminalNative i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("terminalNative\.hero\.tagline"\)/);
  assert.match(source, /t\("terminalNative\.features\.title"\)/);
  assert.match(source, /t\("terminalNative\.pricing\.title"\)/);
  assert.match(source, /t\("terminalNative\.heroTerminal\.title"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("Terminal style welcome page provides resources in Chinese and English", () => {
  assert.equal(cn.terminalNative.hero.tagline, en.terminalNative.hero.tagline);
  assert.equal(en.terminalNative.hero.tagline, "Online AI development platform");
  assert.equal(cn.terminalNative.features.title, en.terminalNative.features.title);
  assert.equal(en.terminalNative.features.title, "Features");
  assert.equal(cn.terminalNative.pricing.recommended, en.terminalNative.pricing.recommended);
  assert.equal(en.terminalNative.pricing.recommended, "Recommended");
});

test("Terminal style welcome page privatization button points to a separate page", () => {
  assert.match(source, /<HeaderAction to="\/self-hosting">/);
  assert.doesNotMatch(source, /selfHostingActionLink|SELF_HOSTING_DOC_LINK/);
});
