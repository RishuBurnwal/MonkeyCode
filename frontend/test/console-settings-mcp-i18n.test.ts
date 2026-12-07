import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

const sourceFiles = {
  toolsMcp: readSource("../src/components/console/settings/tools-mcp.tsx"),
  addMcpServerDialog: readSource("../src/components/console/settings/add-mcp-server-dialog.tsx"),
};
const cjkPattern = /[\u3400-\u9fff]/;

function readSource(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Set the MCP page using consoleSettings mcp i18n key", () => {
  for (const source of Object.values(sourceFiles)) {
    assert.match(source, /useTranslation/);
    assert.match(source, /consoleSettings\.mcp\./);
    assert.doesNotMatch(source, cjkPattern);
  }

  assert.match(sourceFiles.toolsMcp, /t\("consoleSettings\.mcp\.title"\)/);
  assert.match(sourceFiles.addMcpServerDialog, /t\("consoleSettings\.mcp\.dialog\.addTitle"\)/);
});

test("The Setup MCP page provides resources in Chinese and English", () => {
  assert.equal(cn.consoleSettings.mcp.title, en.consoleSettings.mcp.title);
  assert.equal(en.consoleSettings.mcp.title, "MCP and tools");
  assert.equal(cn.consoleSettings.mcp.actions.add, en.consoleSettings.mcp.actions.add);
  assert.equal(en.consoleSettings.mcp.actions.add, "Add");
  assert.equal(cn.consoleSettings.mcp.delete.description, en.consoleSettings.mcp.delete.description);
  assert.equal(en.consoleSettings.mcp.delete.description, "Delete MCP server \"{{name}}\"? This action cannot be undone.");
});
