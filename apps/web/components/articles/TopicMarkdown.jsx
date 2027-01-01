"use client";

import Markdown from "@uiw/react-markdown-preview";
import { useTheme } from "next-themes";
import MarkdownCodePlayground from "@/components/interactive-code/MarkdownCodePlayground";

// Import the renderer directly: loading it with `ssr: false` left the body of every
// interview answer, guide and cheatsheet out of the HTML that search engines receive.
export default function TopicMarkdown({ content }) {
  const { resolvedTheme } = useTheme();

  return (
    <MarkdownCodePlayground
      data-color-mode={resolvedTheme === "dark" ? "dark" : "light"}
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
