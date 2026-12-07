import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  header: readSource("../src/components/welcome/header.tsx"),
  footer: readSource("../src/components/welcome/footer.tsx"),
  terminalChrome: readSource("../src/components/welcome/terminal-chrome.tsx"),
  legalTerminalPage: readSource("../src/components/welcome/legal-terminal-page.tsx"),
};

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("The welcome page shell component uses welcomeShell i18n key", () => {
  assert.match(sourceFiles.header, /useTranslation/);
  assert.match(sourceFiles.header, /t\("welcomeShell\.nav\.intro"\)/);
  assert.match(sourceFiles.header, /t\("welcomeShell\.actions\.start"\)/);

  assert.match(sourceFiles.footer, /useTranslation/);
  assert.match(sourceFiles.footer, /titleKey: "welcomeShell\.footer\.resources"/);
  assert.match(sourceFiles.footer, /t\(link\.titleKey\)/);
  assert.match(sourceFiles.footer, /t\("welcomeShell\.community\.wechat"\)/);

  assert.match(sourceFiles.terminalChrome, /useTranslation/);
  assert.match(sourceFiles.terminalChrome, /t\("welcomeShell\.terminal\.systemOnline"\)/);
  assert.match(sourceFiles.terminalChrome, /t\("welcomeShell\.footer\.description"\)/);

  assert.match(sourceFiles.legalTerminalPage, /useTranslation/);
  assert.match(sourceFiles.legalTerminalPage, /t\("welcomeShell\.legal\.lastUpdated"/);
  assert.match(sourceFiles.legalTerminalPage, /t\("welcomeShell\.legal\.contents"\)/);
});

test("The welcome page shell provides resources in Chinese and English", () => {
  assert.equal(cn.welcomeShell.nav.intro, en.welcomeShell.nav.intro);
  assert.equal(en.welcomeShell.nav.intro, "Intro");
  assert.equal(cn.welcomeShell.actions.console, en.welcomeShell.actions.console);
  assert.equal(en.welcomeShell.actions.console, "Console");
  assert.equal(cn.welcomeShell.footer.resources, en.welcomeShell.footer.resources);
  assert.equal(en.welcomeShell.footer.resources, "Resources");
  assert.equal(cn.welcomeShell.footer.chaitin, en.welcomeShell.footer.chaitin);
  assert.equal(en.welcomeShell.footer.chaitin, "Chaitin Tech");
  assert.equal(cn.welcomeShell.footer.baizhi, en.welcomeShell.footer.baizhi);
  assert.equal(en.welcomeShell.footer.baizhi, "Baizhi Cloud");
  assert.equal(cn.welcomeShell.footer.cyberserval, "CyberServal");
  assert.equal(en.welcomeShell.footer.cyberserval, "CyberServal");
  assert.equal(cn.welcomeShell.footer.safelineWaf, "SafeLine WAF");
  assert.equal(en.welcomeShell.footer.safelineWaf, "SafeLine WAF");
  assert.match(en.welcomeShell.footer.copyright, /Beijing Chaitin Technology Co\., Ltd\./);
  assert.match(cn.welcomeShell.footer.globalCopyright, /CyberServal Co\., Limited/);
  assert.match(en.welcomeShell.footer.globalCopyright, /CyberServal Co\., Limited/);
  assert.equal(cn.welcomeShell.legal.contents, en.welcomeShell.legal.contents);
  assert.equal(en.welcomeShell.legal.contents, "# Contents");
});

test("Welcome page footer Company link switches between domestic and international versions", () => {
  assert.match(sourceFiles.footer, /const isGlobalRegion = serverConfig\?\.region === "global"/);
  assert.match(sourceFiles.footer, /const companyLinks = isGlobalRegion \?/);
  assert.match(sourceFiles.footer, /const CHAITIN_LINK = "https:\/\/www\.chaitin\.cn\/"/);
  assert.match(sourceFiles.footer, /const BAIZHI_LINK = "https:\/\/www\.baizhi\.cloud\/"/);
  assert.match(sourceFiles.footer, /const CYBERSERVAL_LINK = "https:\/\/www\.cyberserval\.com\/"/);
  assert.match(sourceFiles.footer, /const SAFELINE_WAF_LINK = "https:\/\/cyberserval\.tech\/home"/);
  assert.match(sourceFiles.footer, /\{ titleKey: "welcomeShell\.footer\.chaitin", href: CHAITIN_LINK \}/);
  assert.match(sourceFiles.footer, /\{ titleKey: "welcomeShell\.footer\.baizhi", href: BAIZHI_LINK \}/);
  assert.match(sourceFiles.footer, /\{ titleKey: "welcomeShell\.footer\.cyberserval", href: CYBERSERVAL_LINK \}/);
  assert.match(sourceFiles.footer, /\{ titleKey: "welcomeShell\.footer\.safelineWaf", href: SAFELINE_WAF_LINK \}/);

  assert.match(sourceFiles.terminalChrome, /const CHAITIN_LINK = "https:\/\/www\.chaitin\.cn\/"/);
  assert.match(sourceFiles.terminalChrome, /const BAIZHI_LINK = "https:\/\/www\.baizhi\.cloud\/"/);
  assert.match(sourceFiles.terminalChrome, /const CYBERSERVAL_LINK = "https:\/\/www\.cyberserval\.com\/"/);
  assert.match(sourceFiles.terminalChrome, /const SAFELINE_WAF_LINK = "https:\/\/cyberserval\.tech\/home"/);
  assert.match(sourceFiles.terminalChrome, /const aboutLinks = isGlobalRegion \?/);
  assert.match(sourceFiles.terminalChrome, /\{ titleKey: "welcomeShell\.footer\.chaitin", href: CHAITIN_LINK \}/);
  assert.match(sourceFiles.terminalChrome, /\{ titleKey: "welcomeShell\.footer\.baizhi", href: BAIZHI_LINK \}/);
  assert.match(sourceFiles.terminalChrome, /\{ titleKey: "welcomeShell\.footer\.cyberserval", href: CYBERSERVAL_LINK \}/);
  assert.match(sourceFiles.terminalChrome, /\{ titleKey: "welcomeShell\.footer\.safelineWaf", href: SAFELINE_WAF_LINK \}/);
});

test("The welcome page terminal header hides the registration entrance in the international version.", () => {
  assert.match(sourceFiles.header, /const \{ auth \} = useAppRuntime\(\)/);

  assert.match(sourceFiles.terminalChrome, /const \{ serverConfig \} = useAppRuntime\(\)/);
  assert.match(sourceFiles.terminalChrome, /const isGlobalRegion = serverConfig\?\.region === "global"/);
});

test("Welcome page footer Hide ICP filing information in the international version", () => {
  assert.match(sourceFiles.footer, /const \{ serverConfig \} = useAppRuntime\(\)/);
  assert.match(sourceFiles.footer, /const isGlobalRegion = serverConfig\?\.region === "global"/);
  assert.match(sourceFiles.footer, /isGlobalRegion && link\.titleKey === "welcomeShell\.footer\.icp"/);

  assert.match(sourceFiles.terminalChrome, /!\s*isGlobalRegion \? \([\s\S]*t\("welcomeShell\.footer\.icp"\)[\s\S]*\) : null/);
});

test("Welcome page terminal footer Copyright switches between domestic and international versions", () => {
  assert.match(sourceFiles.terminalChrome, /isGlobalRegion \? "welcomeShell\.footer\.globalCopyright" : "welcomeShell\.footer\.copyright"/);
  assert.match(sourceFiles.terminalChrome, /t\(copyrightKey\)/);
});

test("The resource list on the welcome page does not display the model square", () => {
  assert.doesNotMatch(sourceFiles.footer, /modelSquare|model-square/);
  assert.doesNotMatch(sourceFiles.terminalChrome, /MODEL_SQUARE_LINK|modelSquare|model-square/);
});

test("The welcome page Discord link uses the current invitation address", () => {
  assert.match(sourceFiles.terminalChrome, /DISCORD_INVITE_LINK = "https:\/\/discord\.gg\/2pPmuyr4pP"/);
  assert.doesNotMatch(sourceFiles.terminalChrome, /https:\/\/discord\.gg\/(?!2pPmuyr4pP)/);
});
