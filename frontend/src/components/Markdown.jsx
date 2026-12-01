import { useMemo } from "react";
import { renderMarkdown } from "../lib/markdown";
import { toText } from "../lib/text";
import { Icon, PATHS } from "./Icon";

export function Markdown({ source, emptyText = "No data returned for this section." }) {
  const text = toText(source).trim();
  // renderMarkdown escapes every character of input before adding its own tags.
  const html = useMemo(() => (text ? renderMarkdown(text) : ""), [text]);

  if (!text) {
    return (
      <div className="md">
        <div className="md-empty">
          <Icon d={PATHS.warning} />
          <span>{emptyText}</span>
        </div>
      </div>
    );
  }

  return <div className="md" dangerouslySetInnerHTML={{ __html: html }} />;
}
