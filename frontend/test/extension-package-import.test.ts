import assert from "node:assert/strict";
import test from "node:test";

import { formatExtensionImportResult } from "../src/pages/console/manager/extension-package.ts";

const t = (_key: string, options?: Record<string, unknown>) => {
  const o = options ?? {};
  return `Added ${o.createdSkills} Skills, updated ${o.updatedSkills} Skills, added ${o.createdImages} images, updated ${o.updatedImages} images`;
};

test("Format extension package import results", () => {
  assert.equal(
    formatExtensionImportResult({
      created_skills: 1,
      updated_skills: 2,
      created_images: 3,
      updated_images: 4,
    }, t),
    "Added 1 Skills, updated 2 Skills, added 3 images, updated 4 images",
  );
});

test("When formatting extension package import results, the default count is treated as 0.", () => {
  assert.equal(
    formatExtensionImportResult({}, t),
    "Added 0 Skills, updated 0 Skills, added 0 images, updated 0 images",
  );
});
