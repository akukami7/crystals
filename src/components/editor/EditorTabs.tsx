"use client";

import { X } from "lucide-react";

import { basename } from "@/lib/fs";
import { cn } from "@/lib/utils";
import { useFileStore } from "@/store/file-store";

export function EditorTabs(): JSX.Element {
  const openTabs = useFileStore((state) => state.openTabs);
  const activeFile = useFileStore((state) => state.activeFile);
  const setActiveFile = useFileStore((state) => state.setActiveFile);
  const closeTab = useFileStore((state) => state.closeTab);

  if (openTabs.length === 0) {
    return (
      <div className="flex h-9 items-center border-b border-border bg-panel px-3 text-xs text-muted-foreground">
        No open files
      </div>
    );
  }

  return (
    <div className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-border bg-panel">
      {openTabs.map((path) => {
        const isActive = path === activeFile;
        return (
          <div
            key={path}
            className={cn(
              "group relative flex min-w-0 items-center gap-2 border-r border-border px-3 text-xs",
              isActive
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:bg-muted/40",
            )}
          >
            <button
              type="button"
              onClick={() => setActiveFile(path)}
              className="min-w-0 truncate py-1"
              title={path}
            >
              {basename(path)}
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                closeTab(path);
              }}
              className="invisible rounded p-0.5 text-muted-foreground hover:bg-muted/60 hover:text-foreground group-hover:visible data-[active=true]:visible"
              data-active={isActive}
              aria-label={`Close ${basename(path)}`}
            >
              <X className="h-3 w-3" />
            </button>
            {isActive && (
              <span
                className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                aria-hidden
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
