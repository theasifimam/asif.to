"use client";

import { useSyncExternalStore } from "react";
import Markdown from "@uiw/react-markdown-preview";
import { useTheme } from "next-themes";
import MarkdownCodePlayground from "@/components/interactive-code/MarkdownCodePlayground";

const subscribe = () => () => {};

// Import the renderer directly: loading it with `ssr: false` left the body of every
// interview answer, guide and cheatsheet out of the HTML that search engines receive.
export default function TopicMarkdown({ content }) {
  const { resolvedTheme } = useTheme();
  // The server cannot know the theme and React does not correct attributes that differ while
  // hydrating, so switch to the real theme in the render after it.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <MarkdownCodePlayground
      data-color-mode={hydrated && resolvedTheme === "dark" ? "dark" : "light"}
      className="topic-markdown"
    >
      <Markdown
        source={content || ""}
        className="wmde-markdown"
        style={{ backgroundColor: "transparent", color: "inherit" }}
      />
    </MarkdownCodePlayground>
  );
}
