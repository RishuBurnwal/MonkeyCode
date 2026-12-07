import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(new URL("../src/components/console/nav/nav-balance.tsx", import.meta.url), "utf8");
const cjkPattern = /[\u3400-\u9fff]/;

test("The account balance entry uses navBalance i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("navBalance\.account\.title"\)/);
  assert.match(source, /t\("navBalance\.profile\.changeNameTitle"\)/);
  assert.match(source, /const canRenewSubscription = normalizedSubscriptionPlan === "pro" \|\| normalizedSubscriptionPlan === "ultra"/);
  assert.match(source, /t\("navBalance\.plan\.upgrade"\)/);
  assert.match(source, /t\("navBalance\.plan\.renew"\)/);
  assert.match(source, /t\("navBalance\.balance\.creditBill"\)/);
  assert.match(source, /detail: \{ section: "usage" \}/);
  assert.match(source, /t\("navBalance\.security\.changePassword"\)/);
  assert.match(source, /t\("navBalance\.logout\.title"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The account balance portal provides resources in Chinese and English", () => {
  assert.equal(cn.navBalance.account.title, en.navBalance.account.title);
  assert.equal(en.navBalance.account.title, "My account");
  assert.equal(cn.navBalance.plan.upgrade, en.navBalance.plan.upgrade);
  assert.equal(en.navBalance.plan.upgrade, "Upgrade membership");
  assert.equal(cn.navBalance.plan.renew, en.navBalance.plan.renew);
  assert.equal(en.navBalance.plan.renew, "Renew");
  assert.equal(cn.navBalance.balance.creditBill, en.navBalance.balance.creditBill);
  assert.equal(en.navBalance.balance.creditBill, "Credit bill");
  assert.equal(cn.navBalance.security.changePassword, en.navBalance.security.changePassword);
  assert.equal(en.navBalance.security.changePassword, "Change password");
  assert.equal(cn.navBalance.email.sendVerification, en.navBalance.email.sendVerification);
  assert.equal(en.navBalance.email.sendVerification, "Send verification email");
});
