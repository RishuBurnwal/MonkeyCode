import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  fileManager: readSource("../src/pages/console/user/file-manager.tsx"),
  createFolder: readSource("../src/components/console/files/create-folder.tsx"),
  createFile: readSource("../src/components/console/files/create-file.tsx"),
  copy: readSource("../src/components/console/files/copy.tsx"),
  move: readSource("../src/components/console/files/move.tsx"),
  uploadFile: readSource("../src/components/console/files/upload-file.tsx"),
  editor: readSource("../src/components/console/files/editor.tsx"),
  filePicker: readSource("../src/components/console/files/file-picker-dialog.tsx"),
};
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("File management pages and pop-up windows use consoleFiles i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
    assert.match(source, /consoleFiles\./);
    assert.doesNotMatch(source, cjkPattern);
  }

  assert.match(sourceFiles.fileManager, /t\("consoleFiles\.actions\.parentDirectory"\)/);
  assert.match(sourceFiles.fileManager, /t\("consoleFiles\.dialog\.deleteDescription"/);
  assert.match(sourceFiles.filePicker, /t\("consoleFiles\.picker\.title"\)/);
});

test("Document management provides resources in Chinese and English", () => {
  assert.equal(cn.consoleFiles.actions.createFolder, en.consoleFiles.actions.createFolder);
  assert.equal(en.consoleFiles.actions.createFolder, "Create folder");
  assert.equal(cn.consoleFiles.table.modifiedAt, en.consoleFiles.table.modifiedAt);
  assert.equal(en.consoleFiles.table.modifiedAt, "Modified");
  assert.equal(cn.consoleFiles.picker.title, en.consoleFiles.picker.title);
  assert.equal(en.consoleFiles.picker.title, "Select artifacts");
});
