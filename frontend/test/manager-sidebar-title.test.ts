import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const navTeamsSource = readFileSync(
  new URL("../src/components/manager/nav-teams.tsx", import.meta.url),
  "utf8",
);

test("The management backend sidebar does not render the enterprise management group title", () => {
  assert.equal(
    navTeamsSource.includes("<SidebarGroupLabel>Enterprise Management</SidebarGroupLabel>"),
    false,
    `${repoRoot}/src/components/manager/nav-teams.tsx should not render enterprise management group label`,
  );
});
