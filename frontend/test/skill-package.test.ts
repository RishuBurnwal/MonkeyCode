import assert from "node:assert/strict";
import test from "node:test";

import {
  findSkillMarkdownPath,
  normalizeSkillTags,
  parseSkillMarkdown,
} from "../src/components/manager/skill-package.ts";

const skillMarkdown = `---
name: design system patterns
description: Build scalable design systems using design tokens, theming infrastructure, and component architecture patterns.
tags: ["front end", "design", "front end"]
---


Use these instructions to build a design system.
`;

test("Parse SKILL.md frontmatter to generate a confirmable Skill form draft", () => {
  const parsed = parseSkillMarkdown(skillMarkdown);

  assert.equal(parsed.name, "design system patterns");
  assert.equal(parsed.description, "Build scalable design systems using design tokens, theming infrastructure, and component architecture patterns.");
  assert.deepEqual(parsed.tags, ["front end", "design"]);
  assert.equal(parsed.content, skillMarkdown);
});

test("Allow SKILL.md without frontmatter to have metadata manually filled in by the user", () => {
  const content = `# Custom Skill

This is the Skill body.
`;

  const parsed = parseSkillMarkdown(content);

  assert.equal(parsed.name, "");
  assert.equal(parsed.description, "");
  assert.deepEqual(parsed.tags, []);
  assert.equal(parsed.content, content);
  assert.equal(parsed.body, content);
});

test("frontmatter retains parsed fields and leaves empty missing fields when some metadata is missing", () => {
  const content = `---
name: Only name
tags:
  - test
---

`;

  const parsed = parseSkillMarkdown(content);

  assert.equal(parsed.name, "Only name");
  assert.equal(parsed.description, "");
  assert.deepEqual(parsed.tags, ["test"]);
  assert.equal(parsed.content, content);
});

test("Tag input supports arrays, comma strings and deduplication", () => {
  assert.deepEqual(normalizeSkillTags(["front end", "design", "front end", " "]), ["front end", "design"]);
  assert.deepEqual(normalizeSkillTags("Front-end, design, testing\ndevelopment"), ["Front-end", "design", "testing", "development"]);
});

test("The zip package path list preferentially selects the shortest SKILL.md", () => {
  assert.equal(
    findSkillMarkdownPath([
      "design-system/references/token.md",
      "design-system/SKILL.md",
      "design-system/nested/SKILL.md",
    ]),
    "design-system/SKILL.md",
  );
});
