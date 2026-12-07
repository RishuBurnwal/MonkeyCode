import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import cn from "../src/i18n/resources/cn.ts";
import en from "../src/i18n/resources/en.ts";

type MetaResources = {
  meta?: {
    default: {
      title: string;
      description: string;
      keywords: string;
    };
  };
};

type DocumentMetaModule = {
  patchDocumentMeta: (
    translate: (key: string) => string,
    targetDocument: Document,
  ) => void;
};

type FakeMetaElement = {
  name: string;
  content: string;
  setAttribute: (name: string, value: string) => void;
};

async function loadDocumentMetaModule(): Promise<DocumentMetaModule> {
  try {
    return await import("../src/i18n/document-meta.ts");
  } catch (error) {
    assert.fail(
      `document meta module should exist: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function createMetaElement(name = "", content = ""): FakeMetaElement {
  return {
    name,
    content,
    setAttribute(attributeName, value) {
      if (attributeName === "name") {
        this.name = value;
      }

      if (attributeName === "content") {
        this.content = value;
      }
    },
  };
}

function createFakeDocument() {
  const metas = new Map<string, FakeMetaElement>();
  metas.set("description", createMetaElement("description", "default description"));
  metas.set("keywords", createMetaElement("keywords", "default keywords"));

  const fakeDocument = {
    title: "Default title",
    head: {
      appendChild(element: FakeMetaElement) {
        metas.set(element.name, element);
        return element;
      },
    },
    createElement(tagName: string) {
      assert.equal(tagName, "meta");
      return createMetaElement();
    },
    querySelector(selector: string) {
      const match = /^meta\[name="([^"]+)"\]$/.exec(selector);
      return match ? metas.get(match[1]) ?? null : null;
    },
  };

  return {
    document: fakeDocument as unknown as Document,
    metas,
  };
}

test("Global meta translation resources provide Chinese and English default copywriting", () => {
  assert.deepEqual((cn as MetaResources).meta?.default, (en as MetaResources).meta?.default);

  assert.deepEqual((en as MetaResources).meta?.default, {
    title: "MonkeyCode AI Platform",
    description:
      "MonkeyCode AI is an intelligent code generation platform that helps developers build applications faster with AI-powered coding assistants, automated workflows, and smart development tools.",
    keywords: "AI code generation, intelligent programming, developer tools, automated programming, code assistant, AI development platform, MonkeyCode, artificial intelligence programming",
  });
});

test("patchDocumentMeta updates the global title and meta based on the current language translation", async () => {
  const { patchDocumentMeta } = await loadDocumentMetaModule();
  const { document, metas } = createFakeDocument();
  const translations: Record<string, string> = {
    "meta.default.title": "MonkeyCode Intelligent Development Platform",
    "meta.default.description": "Sign in to MonkeyCode",
    "meta.default.keywords": "AI code generation, MonkeyCode",
  };

  patchDocumentMeta((key) => translations[key] ?? key, document);

  assert.equal(document.title, translations["meta.default.title"]);
  assert.equal(metas.get("description")?.content, translations["meta.default.description"]);
  assert.equal(metas.get("keywords")?.content, translations["meta.default.keywords"]);
});

test("initI18n is responsible for triggering the global document meta patch", () => {
  const i18nSource = readFileSync(
    new URL("../src/i18n/index.ts", import.meta.url),
    "utf8",
  );

  assert.match(i18nSource, /patchDocumentMeta/);
  assert.match(i18nSource, /i18n\.t/);
});
