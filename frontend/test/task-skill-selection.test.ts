import assert from "node:assert/strict";
import test from "node:test";

import { filterSelectableSkillIds } from "../src/components/console/task/task-skill-selection.ts";

test("By default, the selected skill only retains the IDs that exist in the current skill list.", () => {
  assert.deepEqual(
    filterSelectableSkillIds(["missing-a", "skill-a", "missing-b"], [
      { id: "skill-a" },
      { id: "skill-b" },
    ]),
    ["skill-a"],
  );
});

test("Ignore skill items without ID when filtering selected skills", () => {
  assert.deepEqual(
    filterSelectableSkillIds(["skill-a", "skill-b"], [
      { id: "" },
      { name: "missing id" },
      { id: "skill-b" },
    ]),
    ["skill-b"],
  );
});
