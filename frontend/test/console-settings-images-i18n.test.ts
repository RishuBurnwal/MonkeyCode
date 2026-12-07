import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  addImage: readSource("../src/components/console/settings/add-image.tsx"),
  editImage: readSource("../src/components/console/settings/edit-image.tsx"),
  images: readSource("../src/components/console/settings/images.tsx"),
};
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Set the mirror page using consoleSettings i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
    assert.match(source, /consoleSettings\.images\./);
    assert.doesNotMatch(source, cjkPattern);
  }

  assert.match(sourceFiles.addImage, /t\("consoleSettings\.images\.add\.title"\)/);
  assert.match(sourceFiles.editImage, /t\("consoleSettings\.images\.edit\.title"\)/);
  assert.match(sourceFiles.images, /t\("consoleSettings\.images\.title"\)/);
});

test("The mirror setting page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.images.title, en.consoleSettings.images.title);
  assert.equal(en.consoleSettings.images.title, "System images");
  assert.equal(cn.consoleSettings.images.add.title, en.consoleSettings.images.add.title);
  assert.equal(en.consoleSettings.images.add.title, "Bind system image");
  assert.equal(cn.consoleSettings.images.delete.description, en.consoleSettings.images.delete.description);
  assert.equal(en.consoleSettings.images.delete.description, "Remove image \"{{name}}\"? This action cannot be undone.");
});
