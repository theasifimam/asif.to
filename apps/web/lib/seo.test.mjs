import test from "node:test";
import assert from "node:assert/strict";
import { chapterCanonicalUrl, contentCanonicalUrl } from "./seo.js";

test("chapterCanonicalUrl ignores legacy /courses/ canonicals that only redirect", () => {
  assert.equal(
    chapterCanonicalUrl(
      "https://asif.to/courses/csharp-dotnet-complete-course/generics-enums-and-type-safety",
      "/csharp-and-dotnet/generics-enums-and-type-safety",
    ),
    "https://asif.to/csharp-and-dotnet/generics-enums-and-type-safety",
  );
  assert.equal(
    chapterCanonicalUrl("/courses/react-native/intro", "/react-native/intro"),
    "https://asif.to/react-native/intro",
  );
});

test("chapterCanonicalUrl keeps other stored canonicals and falls back when empty", () => {
  assert.equal(
    chapterCanonicalUrl("https://asif.to/reactjs/chapter-7-useeffect-hook", "/reactjs/x"),
    "https://asif.to/reactjs/chapter-7-useeffect-hook",
  );
  assert.equal(
    chapterCanonicalUrl("https://example.com/courses/a/b", "/a/b"),
    "https://example.com/courses/a/b",
  );
  assert.equal(chapterCanonicalUrl("", "/reactjs/chapter-1"), "https://asif.to/reactjs/chapter-1");
});

test("contentCanonicalUrl drops stored canonicals left behind by renames", () => {
  const path = "/javascript/interview-questions/web-components";
  assert.equal(contentCanonicalUrl("https://asif.to/javascript-complete-guide/interview-questions/web-components", path), `https://asif.to${path}`);
  assert.equal(contentCanonicalUrl("https://asif.to/javascript/interview-questions/dom/web-components", path), "https://asif.to/javascript/interview-questions/dom/web-components");
  assert.equal(contentCanonicalUrl("https://asif.to/reactjs/hooks/useeffect", "/reactjs/useeffect"), "https://asif.to/reactjs/useeffect");
  assert.equal(contentCanonicalUrl("/articles/old-slug", "/articles/new-slug"), "https://asif.to/articles/new-slug");
  assert.equal(contentCanonicalUrl("https://example.com/original", path), "https://example.com/original");
  assert.equal(contentCanonicalUrl("", path), `https://asif.to${path}`);
});
