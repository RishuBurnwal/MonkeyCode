import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  addIdentity: readSource("../src/components/console/settings/add-identity.tsx"),
  editIdentity: readSource("../src/components/console/settings/edit-identity.tsx"),
  identities: readSource("../src/components/console/settings/identities.tsx"),
};
const commonSource = readSource("../src/utils/common.tsx");
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Set the identity page using consoleSettings identities i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
    assert.match(source, /consoleSettings\.identities\./);
    assert.doesNotMatch(source, cjkPattern);
  }

  assert.match(sourceFiles.addIdentity, /t\("consoleSettings\.identities\.add\.title"\)/);
  assert.match(sourceFiles.editIdentity, /t\("consoleSettings\.identities\.edit\.title"\)/);
  assert.match(sourceFiles.identities, /t\("consoleSettings\.identities\.title"\)/);
  assert.match(sourceFiles.identities, /identity\.is_installation_app === true/);
  assert.match(sourceFiles.identities, /t\("consoleSettings\.identities\.actions\.rebind"\)/);
});

test("The Set Identity page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.identities.title, en.consoleSettings.identities.title);
  assert.equal(en.consoleSettings.identities.title, "Git platform identities");
  assert.equal(cn.consoleSettings.identities.actions.bindOther, en.consoleSettings.identities.actions.bindOther);
  assert.equal(en.consoleSettings.identities.actions.bindOther, "Bind another platform");
  assert.equal(cn.consoleSettings.identities.actions.rebind, en.consoleSettings.identities.actions.rebind);
  assert.equal(en.consoleSettings.identities.actions.rebind, "Rebind");
  assert.equal(cn.consoleSettings.identities.delete.description, en.consoleSettings.identities.delete.description);
  assert.equal(en.consoleSettings.identities.delete.description, "Remove identity \"{{name}}\"? This action cannot be undone.");
});

test("GitHub App binding address switches between domestic and international versions", () => {
  assert.match(sourceFiles.identities, /useAppRuntime/);
  assert.match(sourceFiles.identities, /const isGlobalRegion = serverConfig\?\.region === "global"/);
  assert.match(sourceFiles.identities, /getGithubAppInstallUrl\(isGlobalRegion\)/);
  assert.match(commonSource, /getGithubAppInstallUrl\(isGlobalRegion: boolean\)/);
  assert.match(commonSource, /https:\/\/github\.com\/apps\/monkeycode-global\/installations\/new/);
  assert.match(commonSource, /https:\/\/github\.com\/apps\/monkeycode-ai\/installations\/new/);
  assert.doesNotMatch(commonSource, /mcai-dev-nb|window\.location\.origin/);
});
