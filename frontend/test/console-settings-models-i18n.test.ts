import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  models: readSource("../src/components/console/settings/models.tsx"),
  addModel: readSource("../src/components/console/settings/add-model.tsx"),
  editModel: readSource("../src/components/console/settings/edit-model.tsx"),
  providerModelCombobox: readSource("../src/components/console/settings/provider-model-combobox.tsx"),
};
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Set the model page using consoleSettings models i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
    assert.match(source, /consoleSettings\.models\./);
    assert.doesNotMatch(source, cjkPattern);
  }

  assert.match(sourceFiles.models, /t\("consoleSettings\.models\.title"\)/);
  assert.match(sourceFiles.addModel, /t\("consoleSettings\.models\.add\.title"\)/);
  assert.match(sourceFiles.editModel, /t\("consoleSettings\.models\.edit\.title"\)/);
});

test("The setting model page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.models.title, en.consoleSettings.models.title);
  assert.equal(en.consoleSettings.models.title, "AI models");
  assert.equal(cn.consoleSettings.models.actions.bind, en.consoleSettings.models.actions.bind);
  assert.equal(en.consoleSettings.models.actions.bind, "Bind");
  assert.equal(cn.consoleSettings.models.actions.copy, en.consoleSettings.models.actions.copy);
  assert.equal(en.consoleSettings.models.actions.copy, "Copy");
  assert.equal(cn.consoleSettings.models.remove.description, en.consoleSettings.models.remove.description);
  assert.equal(en.consoleSettings.models.remove.description, "Remove model \"{{name}}\"? This action cannot be undone.");
});

test("Model settings provide a shared searchable model selector", () => {
  assert.match(sourceFiles.providerModelCombobox, /CommandInput/);
  assert.match(sourceFiles.providerModelCombobox, /filterAndGroupProviderModels/);
  assert.match(sourceFiles.providerModelCombobox, /useDeferredValue/);
  assert.match(sourceFiles.providerModelCombobox, /deferredQuery/);
  assert.match(sourceFiles.providerModelCombobox, /useMemo/);
  assert.match(sourceFiles.providerModelCombobox, /isSearchPending/);
  assert.match(sourceFiles.providerModelCombobox, /getProviderModelCommandValue/);
  assert.match(sourceFiles.providerModelCombobox, /role="combobox"/);
  assert.match(sourceFiles.providerModelCombobox, /groupedModels\.map/);
  assert.match(sourceFiles.providerModelCombobox, /disabled=\{disabled \|\| loading\}/);
  assert.match(sourceFiles.providerModelCombobox, /<Popover modal/);
  assert.match(sourceFiles.providerModelCombobox, /side="bottom"/);
  assert.match(sourceFiles.providerModelCombobox, /avoidCollisions=\{false\}/);
  assert.match(sourceFiles.providerModelCombobox, /--radix-popover-content-available-height/);
});

test("Model search provides Chinese and English copywriting", () => {
  assert.equal(cn.consoleSettings.models.placeholders.searchModel, en.consoleSettings.models.placeholders.searchModel);
  assert.equal(en.consoleSettings.models.placeholders.searchModel, "Search model ID");
  assert.equal(cn.consoleSettings.models.noSearchResults, en.consoleSettings.models.noSearchResults);
  assert.equal(en.consoleSettings.models.noSearchResults, "No matching models");
});

test("Add and edit model forms to reuse model search components", () => {
  assert.match(sourceFiles.addModel, /ProviderModelCombobox/);
  assert.match(sourceFiles.editModel, /ProviderModelCombobox/);
  assert.doesNotMatch(sourceFiles.addModel, /const getGroupedModels/);
  assert.doesNotMatch(sourceFiles.editModel, /const getGroupedModels/);
});
