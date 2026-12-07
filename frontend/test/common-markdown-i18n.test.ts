import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const markdownSource = readFileSync(new URL("../src/components/common/markdown.tsx", import.meta.url), "utf8");
const editorSource = readFileSync(new URL("../src/components/common/markdown-editor.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("Markdown public components use common i18n key", () => {
  assert.match(markdownSource, /useTranslation/);
  assert.match(markdownSource, /t\("common\.markdown\.copyCode"\)/);
  assert.match(editorSource, /useTranslation/);
  assert.match(editorSource, /t\("common\.markdownEditor\.uploadSuccess"\)/);
  assert.match(editorSource, /t\("common\.markdownEditor\.previewTitle"\)/);
  assert.doesNotMatch(markdownSource, cjkPattern);
  assert.doesNotMatch(editorSource, cjkPattern);
});

test("Markdown public components provide Chinese and English resources", () => {
  assert.equal(cn.common.markdown.copyCode, en.common.markdown.copyCode);
  assert.equal(en.common.markdown.copyCode, "Copy code");
  assert.equal(cn.common.markdownEditor.uploadingImage, en.common.markdownEditor.uploadingImage);
  assert.equal(en.common.markdownEditor.uploadingImage, "Uploading image...");
});
