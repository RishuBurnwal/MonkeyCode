import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/components/mode-toggle.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("Theme switching menu uses common i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("common\.theme\.light"\)/);
  assert.match(source, /t\("common\.theme\.dark"\)/);
  assert.match(source, /t\("common\.theme\.system"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The theme switching menu provides resources in Chinese and English", () => {
  assert.equal(cn.common.theme.light, en.common.theme.light);
  assert.equal(en.common.theme.light, "Light mode");
  assert.equal(cn.common.theme.system, en.common.theme.system);
  assert.equal(en.common.theme.system, "Follow system");
});

test("Theme switching menu can accommodate long English copywriting", () => {
  assert.match(source, /<DropdownMenuContent align="end" className="w-max min-w-40">/);
});
