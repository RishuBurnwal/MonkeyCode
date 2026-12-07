import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLanguageCookie,
  detectLanguageFromBrowser,
  getDayjsLocale,
  getHtmlLang,
  isAppLanguage,
  resolveInitialLanguage,
} from "../src/i18n/language.ts";

test("Language cookies only accept cn and en", () => {
  assert.equal(isAppLanguage("cn"), true);
  assert.equal(isAppLanguage("en"), true);
  assert.equal(isAppLanguage("zh-CN"), false);
  assert.equal(isAppLanguage("english"), false);
  assert.equal(isAppLanguage(""), false);
});

test("Legal language cookies take precedence over browser language", () => {
  assert.equal(resolveInitialLanguage("cn", "en-US"), "cn");
  assert.equal(resolveInitialLanguage("en", "zh-CN"), "en");
});

test("Reinitialize based on browser language when missing or illegal language cookie", () => {
  assert.equal(resolveInitialLanguage(undefined, "zh-CN"), "cn");
  assert.equal(resolveInitialLanguage("zh-CN", "en-US"), "en");
});

test("Hit cn when the browser's preferred language is Chinese", () => {
  assert.equal(detectLanguageFromBrowser("zh-Hant-TW"), "cn");
  assert.equal(detectLanguageFromBrowser("zh"), "cn");
});

test("When the browser's preferred language is not Chinese, use en", () => {
  assert.equal(detectLanguageFromBrowser("en-US"), "en");
  assert.equal(detectLanguageFromBrowser("ja-JP"), "en");
  assert.equal(detectLanguageFromBrowser(null), "en");
  assert.equal(detectLanguageFromBrowser(""), "en");
});

test("Language mapped to html lang and dayjs locale", () => {
  assert.equal(getHtmlLang("cn"), "zh-CN");
  assert.equal(getHtmlLang("en"), "en");
  assert.equal(getDayjsLocale("cn"), "zh-cn");
  assert.equal(getDayjsLocale("en"), "en");
});

test("To write cookies use language=cn/en", () => {
  assert.match(buildLanguageCookie("cn"), /^language=cn;/);
  assert.match(buildLanguageCookie("en"), /^language=en;/);
});
