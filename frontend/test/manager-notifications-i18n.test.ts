import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const source = readFileSync(
  new URL("../src/components/manager/team-notifications.tsx", import.meta.url),
  "utf8",
);
const cjkPattern = /[\u3400-\u9fff]/;

test("The team notification component uses the managerNotifications i18n key", () => {
  assert.match(source, /useTranslation/);
  assert.match(source, /t\("managerNotifications\.title"\)/);
  assert.match(source, /t\("managerNotifications\.actions\.addReceiver"\)/);
  assert.match(source, /t\("managerNotifications\.receiverTypes\.dingtalk"\)/);
  assert.match(source, /t\("managerNotifications\.toast\.loadChannelsFailed"\)/);
  assert.doesNotMatch(source, cjkPattern);
});

test("The team notification component provides resources in Chinese and English", () => {
  assert.equal(cn.managerNotifications.title, en.managerNotifications.title);
  assert.equal(en.managerNotifications.title, "Notifications");
  assert.equal(cn.managerNotifications.actions.addReceiver, en.managerNotifications.actions.addReceiver);
  assert.equal(en.managerNotifications.actions.addReceiver, "Add receiver");
  assert.equal(cn.managerNotifications.receiverTypes.dingtalk, en.managerNotifications.receiverTypes.dingtalk);
  assert.equal(en.managerNotifications.receiverTypes.dingtalk, "DingTalk bot");
});
