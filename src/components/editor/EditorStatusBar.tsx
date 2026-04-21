"use client";

import { useFileStore } from "@/store/file-store";
import { languageForPath } from "@/lib/fs";

export function EditorStatusBar(): JSX.Element {
  const activeFile = useFileStore((state) => state.activeFile);
  const cursor = useFileStore((state) => state.cursor);
  const selection = useFileStore((state) => state.selection);

  const selectionSummary = selection
    ? `${selection.text.length} char${selection.text.length === 1 ? "" : "s"} selected`
    : null;

  return (
    <div className="flex h-6 shrink-0 items-center justify-between border-t border-border bg-panel px-3 text-[11px] text-muted-foreground">
      <span className="truncate font-mono">{activeFile || "—"}</span>
      <div className="flex items-center gap-4">
        {selectionSummary && <span>{selectionSummary}</span>}
        <span>
          Ln {cursor?.line ?? 1}, Col {cursor?.column ?? 1}
        </span>
        <span className="uppercase">{languageForPath(activeFile)}</span>
      </div>
    </div>
  );
}
