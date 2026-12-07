import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const commonSource = readFileSync(
  new URL("../src/utils/common.tsx", import.meta.url),
  "utf8",
).replace(/\r\n/g, "\n");

const functionSourceMatch = commonSource.match(
  /export function selectPreferredTaskModel[\s\S]*?\n}\n\n\nexport function selectHost/,
);

test("The default task model uses the first available model in the model list when neither the package nor the public model is available.", () => {
  assert.ok(functionSourceMatch, "selectPreferredTaskModel source should be present");

  const functionSource = functionSourceMatch[0];
  const preferredModelIndex = functionSource.indexOf("const preferredModel = models");
  const fallbackModelIndex = functionSource.indexOf("const fallbackModel = models.find");
  const emptyReturnIndex = functionSource.indexOf('return ""');

  assert.ok(preferredModelIndex >= 0, "should first try public preferred models");
  assert.ok(fallbackModelIndex > preferredModelIndex, "fallback should run after public preferred models");
  assert.ok(emptyReturnIndex > fallbackModelIndex, "fallback should run before returning an empty model id");

  const fallbackSource = functionSource.slice(fallbackModelIndex, emptyReturnIndex);
  assert.match(fallbackSource, /model\.id/);
  assert.match(fallbackSource, /canUseModelBySubscription\(model, subscription\)/);
  assert.doesNotMatch(fallbackSource, /owner\?\.type === ConstsOwnerType\.OwnerTypePublic/);
});
