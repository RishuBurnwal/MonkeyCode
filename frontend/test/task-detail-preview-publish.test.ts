import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const pageSource = readFileSync(
  new URL("../src/pages/console/user/task/task-detail.tsx", import.meta.url),
  "utf8",
);
const chatInputSource = readFileSync(
  new URL("../src/components/console/task/chat-inputbox.tsx", import.meta.url),
  "utf8",
);

test("The task details preview pop-up window supports automatic sending of release instructions after confirmation.", () => {
  assert.match(chatInputSource, /export interface TaskChatInputBoxHandle/);
  assert.match(chatInputSource, /submitPublishWebsite: \(\) => void/);
  assert.match(chatInputSource, /React\.useImperativeHandle\(ref/);
  assert.match(chatInputSource, /content: t\("taskDetail\.chat\.commands\.publishPrompt"\)/);
  assert.match(chatInputSource, /submitInputSnapshot\(publishInput\)/);
  assert.doesNotMatch(chatInputSource, /setContent\(t\("taskDetail\.chat\.commands\.publishPrompt"\)\)/);
  assert.doesNotMatch(chatInputSource, /requestPublishWebsite/);
  assert.doesNotMatch(chatInputSource, /taskDetail\.chat\.commands\.publishWebsite/);
  assert.doesNotMatch(chatInputSource, /taskDetail\.chat\.commands\.publishWebsiteDescription/);

  assert.match(pageSource, /TaskChatInputBoxHandle/);
  assert.match(pageSource, /useAppRuntime/);
  assert.match(pageSource, /const canPublishWebsite = !IS_OFFLINE_EDITION && serverConfig\?\.region === "cn"/);
  assert.match(pageSource, /chatInputRef/);
  assert.match(pageSource, /publishConfirmDialogOpen/);
  assert.match(pageSource, /chatInputRef\.current\?\.submitPublishWebsite\(\)/);
  assert.doesNotMatch(pageSource, /requestPublishWebsite/);
  assert.match(pageSource, /<Dialog open=\{publishConfirmDialogOpen\} onOpenChange=\{setPublishConfirmDialogOpen\}>/);
  assert.doesNotMatch(pageSource, /<AlertDialog open=\{publishConfirmDialogOpen\}/);
  assert.match(pageSource, /t\("taskDetail\.page\.dialogs\.publishWebsite\.description"\)/);
  assert.match(pageSource, /t\("taskDetail\.page\.dialogs\.publishWebsite\.confirm"\)/);

  const panelButtonGroupMatch = pageSource.match(
    /<IconTerminal2[\s\S]*?t\("taskDetail\.panels\.preview"\)[\s\S]*?<IconUpload[\s\S]*?t\("taskDetail\.page\.dialogs\.publishWebsite\.button"\)[\s\S]*?<\/div>/,
  );
  assert.ok(panelButtonGroupMatch, "publish button should sit next to terminal, files, and preview controls");
  assert.match(panelButtonGroupMatch[0], /canPublishWebsite/);
  assert.match(panelButtonGroupMatch[0], /disabled=\{!canInput\}/);

  const previewDialogMatch = pageSource.match(
    /<Dialog open=\{previewDialogOpen\}[\s\S]*?<\/Dialog>/,
  );
  assert.ok(previewDialogMatch, "preview dialog should be present");
  assert.doesNotMatch(
    previewDialogMatch[0],
    /taskDetail\.page\.dialogs\.publishWebsite\.button/,
    "publish button should not be inside the preview dialog",
  );
});

test("Task details preview release confirmation provides Chinese and English resources", () => {
  assert.equal(cn.taskDetail.page.dialogs.publishWebsite.button, en.taskDetail.page.dialogs.publishWebsite.button);
  assert.equal(en.taskDetail.page.dialogs.publishWebsite.button, "Publish");
  assert.equal(
    cn.taskDetail.page.dialogs.publishWebsite.description,
    en.taskDetail.page.dialogs.publishWebsite.description,
  );
  assert.equal(
    en.taskDetail.page.dialogs.publishWebsite.description,
    "This will package the web app from the current task and publish it to the MonkeyCode portfolio. It will be publicly accessible after publishing.",
  );
});
