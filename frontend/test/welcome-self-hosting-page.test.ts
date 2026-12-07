import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  app: readSource("../src/App.tsx"),
  page: readSource("../src/pages/self-hosting.tsx"),
  terminalChrome: readSource("../src/components/welcome/terminal-chrome.tsx"),
  terminalNative: readSource("../src/components/welcome/terminal-native-page.tsx"),
};

function readSource(path: string) {
  const sourceUrl = new URL(path, import.meta.url);
  return existsSync(sourceUrl) ? readFileSync(sourceUrl, "utf8") : "";
}

test("The private deployment page is registered as an independent route", () => {
  assert.match(sourceFiles.app, /import SelfHostingPage from "\.\/pages\/self-hosting"/);
  assert.match(sourceFiles.app, /<Route path="\/self-hosting" element=\{<SelfHostingPage \/>} \/>/);

  assert.match(sourceFiles.page, /TerminalHeader homeAnchors=\{false}/);
  assert.match(sourceFiles.page, /<TerminalFooter \/>/);
  assert.match(sourceFiles.page, /t\("selfHostingPage\.hero\.title"\)/);
});

test("The privatized entrance of the welcome page points to a separate page", () => {
  assert.match(sourceFiles.terminalChrome, /const SELF_HOSTING_PAGE_PATH = "\/self-hosting"/);
  assert.match(sourceFiles.terminalChrome, /\{ labelKey: "welcomeShell\.nav\.selfHosting", href: SELF_HOSTING_PAGE_PATH }/);
  assert.doesNotMatch(sourceFiles.terminalChrome, /#self-hosting/);

  assert.match(sourceFiles.terminalNative, /<HeaderAction to="\/self-hosting">/);
  assert.doesNotMatch(sourceFiles.terminalNative, /selfHostingActionLink|SELF_HOSTING_DOC_LINK/);
});

test("The privatization deployment page provides Chinese and English copywriting", () => {
  assert.equal(cn.selfHostingPage?.hero.title, en.selfHostingPage?.hero.title);
  assert.equal(en.selfHostingPage?.hero.title, "Private deployment");
  assert.equal(cn.selfHostingPage?.sections.scenarios.title, en.selfHostingPage?.sections.scenarios.title);
  assert.equal(en.selfHostingPage?.sections.scenarios.title, "When to use it");
  assert.equal(cn.selfHostingPage?.actions.docs, en.selfHostingPage?.actions.docs);
  assert.equal(en.selfHostingPage?.actions.docs, "Deploy for free");
  assert.equal(cn.selfHostingPage?.actions.contact, en.selfHostingPage?.actions.contact);
  assert.equal(en.selfHostingPage?.actions.contact, "Discuss paid plans");
});

test("Private deployment page hero does not display the deployment path card", () => {
  assert.doesNotMatch(sourceFiles.page, /selfHostingPage\.hero\.panelTitle/);
  assert.doesNotMatch(sourceFiles.page, /selfHostingPage\.hero\.terminal|selfHostingPage\.hero\.stats/);
  assert.doesNotMatch(sourceFiles.page, /monkey deploy --self-hosted|self-hosted/);

  assert.equal(cn.selfHostingPage?.hero.panelTitle, undefined);
  assert.equal(en.selfHostingPage?.hero.panelTitle, undefined);
  assert.equal(cn.selfHostingPage?.hero.terminal, undefined);
  assert.equal(en.selfHostingPage?.hero.terminal, undefined);
  assert.equal(cn.selfHostingPage?.hero.stats, undefined);
  assert.equal(en.selfHostingPage?.hero.stats, undefined);
});

test("Use the full width of the hero content of the private deployment page and adjust the button order", () => {
  assert.doesNotMatch(sourceFiles.page, /<div className="max-w-\[760px\]">/);
  assert.doesNotMatch(sourceFiles.page, /<p className="mt-5 max-w-\[680px\]/);
  assert.match(
    sourceFiles.page,
    /<PageAction href=\{SELF_HOSTING_DOC_LINK} primary>[\s\S]*selfHostingPage\.actions\.docs[\s\S]*<PageAction href=\{CONSULT_LINK}>[\s\S]*selfHostingPage\.actions\.contact[\s\S]*<PageAction href=\{GITHUB_LINK}>[\s\S]*selfHostingPage\.actions\.github/
  );
});

test("The privatized deployment page combines resources, installations, and processes into a deployment process", () => {
  assert.match(sourceFiles.page, /label="DEPLOYMENT"/);
  assert.match(sourceFiles.page, /title=\{t\("selfHostingPage\.sections\.deploymentFlow\.title"\)\}/);
  assert.match(sourceFiles.page, /const deploymentStepKeys = \["prepareResources", "installConsole", "installHost", "configureModels", "createAccounts", "startUsing"\] as const/);
  assert.doesNotMatch(sourceFiles.page, /label="RESOURCES"|label="INSTALL"|label="FLOW"|flowKeys/);
  assert.doesNotMatch(sourceFiles.page, /sections\.resources|sections\.install|sections\.flow/);

  assert.equal(cn.selfHostingPage?.sections.deploymentFlow.title, en.selfHostingPage?.sections.deploymentFlow.title);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.title, "Deployment flow");
  assert.deepEqual(Object.keys(cn.selfHostingPage?.sections.deploymentFlow.steps ?? {}), [
    "prepareResources",
    "installConsole",
    "installHost",
    "configureModels",
    "createAccounts",
    "startUsing",
  ]);
  assert.equal(cn.selfHostingPage?.sections.resources, undefined);
  assert.equal(en.selfHostingPage?.sections.resources, undefined);
  assert.equal(cn.selfHostingPage?.sections.install, undefined);
  assert.equal(en.selfHostingPage?.sections.install, undefined);
  assert.equal(cn.selfHostingPage?.sections.flow, undefined);
  assert.equal(en.selfHostingPage?.sections.flow, undefined);
});

test("Privatized deployment process uses step bar and timeline layout", () => {
  assert.match(sourceFiles.page, /function DeploymentTimelineStep/);
  assert.match(sourceFiles.page, /<nav aria-label=\{t\("selfHostingPage\.sections\.deploymentFlow\.stepperLabel"\)\}/);
  assert.match(sourceFiles.page, /deploymentStepKeys\.map\(\(key, index\) =>/);
  assert.match(sourceFiles.page, /href=\{`#deployment-step-\$\{index \+ 1}`\}/);
  assert.match(sourceFiles.page, /id=\{`deployment-step-\$\{stepNumber}`\}/);
  assert.match(sourceFiles.page, /scroll-mt-\[120px\]/);
  assert.match(sourceFiles.page, /<ol className="mt-6 space-y-5"/);
  assert.match(sourceFiles.page, /<DeploymentTimelineStep/);
  assert.doesNotMatch(sourceFiles.page, /function DeploymentStep/);

  assert.equal(cn.selfHostingPage?.sections.deploymentFlow.stepperLabel, en.selfHostingPage?.sections.deploymentFlow.stepperLabel);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.stepperLabel, "Deployment steps");
});

test("The privatized deployment process directly displays the console and host installation methods", () => {
  assert.match(sourceFiles.page, /const ONLINE_INSTALL_COMMAND =/);
  assert.match(sourceFiles.page, /bash -c "\$\(curl -fsSL 'https:\/\/monkeycode-ai\.com\/online\/install'\)"/);
  assert.match(sourceFiles.page, /const OFFLINE_INSTALL_COMMAND =/);
  assert.match(sourceFiles.page, /https:\/\/monkeycode-release\.oss-cn-hangzhou\.aliyuncs\.com\/public\/offline-package\/monkeycode-offline-linux-amd64\.tgz/);
  assert.match(sourceFiles.page, /tar -zxvf monkeycode-offline-linux-amd64\.tgz/);
  assert.match(sourceFiles.page, /sh install\.sh/);
  assert.match(sourceFiles.page, /hostInstallStepKeys/);
  assert.match(sourceFiles.page, /role="tablist"/);
  assert.match(sourceFiles.page, /setInstallMethod/);
  assert.match(sourceFiles.page, /installMethod === key/);
  assert.match(sourceFiles.page, /installMethod === "online"/);

  assert.equal(cn.selfHostingPage?.sections.deploymentFlow.steps.installConsole.title, en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.title);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.title, "Install the console");
  assert.equal(cn.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.title, en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.title);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.title, "Online install");
  assert.equal(cn.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.recommendedBadge, en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.recommendedBadge);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.installConsole.methods.online.recommendedBadge, "Recommended");
});

test("The privatized deployment process provides a resource calculator during the resource preparation step.", () => {
  assert.match(sourceFiles.page, /calculateSelfHostingResources/);
  assert.match(sourceFiles.page, /TASK_CONCURRENCY_OPTIONS/);
  assert.match(sourceFiles.page, /setParallelTasks/);
  assert.match(sourceFiles.page, /<select[\s\S]*value=\{parallelTasks\}/);
  assert.match(sourceFiles.page, /onChange=\{\(event\) => setParallelTasks\(Number\(event\.currentTarget\.value\)\)\}/);
  assert.match(sourceFiles.page, /TASK_CONCURRENCY_OPTIONS\.map\(\(option\) => \(\s*<option/);
  assert.match(sourceFiles.page, /IconChevronDown/);
  assert.match(sourceFiles.page, /appearance-none[\s\S]*pr-10/);
  assert.match(sourceFiles.page, /pointer-events-none[\s\S]*right-3/);
  assert.match(sourceFiles.page, /function ServerResourceCard/);
  assert.match(sourceFiles.page, /<ServerResourceCard[\s\S]*resource=\{resourcePlan\.console\}/);
  assert.match(sourceFiles.page, /<ServerResourceCard[\s\S]*resource=\{resourcePlan\.host\}/);
  assert.match(sourceFiles.page, /resource\.cpuCores/);
  assert.match(sourceFiles.page, /resource\.diskGb/);
  assert.match(sourceFiles.page, /<dt className="text-\[11px\] tracking-\[0\.12em\] text-\[var\(--a-fg\)\]">/);
  assert.doesNotMatch(sourceFiles.page, /customLabel|type="number"|valueAsNumber/);
  assert.doesNotMatch(sourceFiles.page, /function ResourceMetric|<ResourceMetric/);
  assert.doesNotMatch(sourceFiles.page, /prepareResources\.summary|prepareResources\.option|prepareResources\.taskCountLabel|setParallelTasks\(option\)/);
  assert.doesNotMatch(sourceFiles.page, /formulaTitle|sections\.resources\.formula|sections\.resources\.rounding/);

  const prepareResources = cn.selfHostingPage?.sections.deploymentFlow.steps.prepareResources;
  assert.equal(prepareResources?.title, "Prepare resources");
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.title, "Prepare resources");
  assert.match(prepareResources?.note ?? "", /Prepare two Linux x86 servers/);
  assert.match(prepareResources?.note ?? "", /ubuntu24\.04/i);
  assert.equal(prepareResources?.calculatorTitle, "Select parallel tasks");
  assert.equal(prepareResources?.taskCountOption, "Run {{taskCount}} tasks concurrently");
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.taskCountOption, "Run {{taskCount}} tasks concurrently");
  assert.equal(prepareResources?.taskCountLabel, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.taskCountLabel, undefined);
  assert.equal(prepareResources?.summary, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.summary, undefined);
  assert.equal(prepareResources?.option, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.option, undefined);
  assert.equal(prepareResources?.customLabel, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.customLabel, undefined);
  assert.equal(prepareResources?.formulaTitle, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.formulaTitle, undefined);
  assert.equal(prepareResources?.formula, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.formula, undefined);
  assert.equal(prepareResources?.requirements, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.requirements, undefined);
  assert.equal(prepareResources?.minimumNote, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.minimumNote, undefined);
  assert.equal(prepareResources?.servers.console.description, undefined);
  assert.equal(en.selfHostingPage?.sections.deploymentFlow.steps.prepareResources.servers.console.description, undefined);
  assert.doesNotMatch(sourceFiles.page, /prepareResources\.requirements|prepareResources\.minimumNote|prepareResources\.servers\.\$\{key}\.description/);
});

test("Private deployment page does not display core capability descriptions", () => {
  assert.doesNotMatch(sourceFiles.page, /capabilityKeys|boundaryKeys|CAPABILITIES/);
  assert.doesNotMatch(sourceFiles.page, /sections\.capabilities|sections\.boundary/);

  assert.equal(cn.selfHostingPage?.sections.capabilities, undefined);
  assert.equal(en.selfHostingPage?.sections.capabilities, undefined);
  assert.equal(cn.selfHostingPage?.sections.boundary, undefined);
  assert.equal(en.selfHostingPage?.sections.boundary, undefined);
});

test("The entry at the bottom of the privatized deployment page points to detailed usage documentation.", () => {
  assert.equal(cn.selfHostingPage?.final.title, en.selfHostingPage?.final.title);
  assert.equal(en.selfHostingPage?.final.title, "Detailed documentation");
});
