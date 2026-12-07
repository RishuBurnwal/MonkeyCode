import assert from "node:assert/strict";
import test from "node:test";

import {
  filterAndGroupProviderModels,
  getProviderModelCommandValue,
} from "../src/components/console/settings/provider-model-options.ts";

const models = [
  { model: "openai/gpt-4.1" },
  { model: "anthropic/claude-sonnet-4" },
  { model: "anthropic/claude-3.7-sonnet" },
  { model: "Google/Gemini-2.5-Pro" },
  { model: "" },
  {},
];

test("Empty search terms return all valid models and stabilize grouping sorting", () => {
  const groups = filterAndGroupProviderModels(models, "", "other");

  assert.deepEqual(groups.map((group) => group.key), [
    "anthropic/claude",
    "Google/Gemini",
    "openai/gpt",
  ]);
  assert.deepEqual(groups[0].models.map((item) => item.model), [
    "anthropic/claude-3.7-sonnet",
    "anthropic/claude-sonnet-4",
  ]);
});

test("Search performs case-independent inclusion matching by full model ID", () => {
  const groups = filterAndGroupProviderModels(models, " GEMINI-2.5 ", "other");

  assert.deepEqual(groups, [{
    key: "Google/Gemini",
    models: [{ model: "Google/Gemini-2.5-Pro" }],
  }]);
});

test("Search supports slashes, periods, dashes and numbers", () => {
  const groups = filterAndGroupProviderModels(models, "claude-3.7", "other");

  assert.deepEqual(groups.flatMap((group) => group.models), [
    { model: "anthropic/claude-3.7-sonnet" },
  ]);

  assert.deepEqual(
    filterAndGroupProviderModels(models, "openai/gpt-4.1", "other")
      .flatMap((group) => group.models),
    [{ model: "openai/gpt-4.1" }],
  );
});

test("If there is no matching result, an empty grouping list is returned.", () => {
  assert.deepEqual(filterAndGroupProviderModels(models, "missing", "other"), []);
});

test("Use fallback grouping when grouping prefix is ​​missing", () => {
  assert.deepEqual(filterAndGroupProviderModels([{ model: "-preview" }], "", "other"), [{
    key: "other",
    models: [{ model: "-preview" }],
  }]);
});

test("Duplicate model IDs keep first entry", () => {
  const first = { model: "openai/gpt-4.1", name: "first" };
  const duplicate = { model: "openai/gpt-4.1", name: "duplicate" };

  const groups = filterAndGroupProviderModels([first, duplicate], "", "other");

  assert.deepEqual(groups.flatMap((group) => group.models), [first]);
});

test("The cmdk logo can still distinguish model IDs with different leading and trailing blanks after trimming.", () => {
  const modelIds = ["model-a", " model-a", "model-a ", "model-a\t"];
  const commandValues = modelIds.map((modelId) => (
    getProviderModelCommandValue(modelId).trim()
  ));

  assert.equal(new Set(commandValues).size, modelIds.length);
});
