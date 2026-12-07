import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/components/console/nav/subscription-plan-dialog.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("The package pop-up window uses subscriptionPlan i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("subscriptionPlan\.dialog\.title"\)/);
  assert.match(source, /t\("subscriptionPlan\.plans\.pro\.name"\)/);
  assert.match(source, /t\("subscriptionPlan\.features\.taskConcurrency\.label"\)/);
  assert.match(source, /t\("subscriptionPlan\.confirm\.renewTitle"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The package pop-up window provides resources in Chinese and English", () => {
  assert.equal(cn.subscriptionPlan.dialog.title, en.subscriptionPlan.dialog.title);
  assert.equal(en.subscriptionPlan.dialog.title, "My plan");
  assert.equal(cn.subscriptionPlan.plans.pro.name, en.subscriptionPlan.plans.pro.name);
  assert.equal(en.subscriptionPlan.plans.pro.name, "Pro");
  assert.equal(cn.subscriptionPlan.actions.subscribePlan, en.subscriptionPlan.actions.subscribePlan);
  assert.equal(en.subscriptionPlan.actions.subscribePlan, "Subscribe to {{plan}}");
});

test("The package pop-up window uses a fixed design height and limits the minimum viewport", () => {
  assert.match(source, /h-120/);
  assert.match(source, /max-h-\[calc\(100dvh-2rem\)\]/);
  assert.doesNotMatch(source, /h-\[40vh\]|max-h-\[80vh\]/);
});
