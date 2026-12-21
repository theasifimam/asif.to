import test from "node:test";
import assert from "node:assert/strict";
import { chapterCanonicalUrl } from "./seo.js";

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
