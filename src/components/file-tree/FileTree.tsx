"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, File as FileIcon, Folder, FolderOpen, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { buildFileTree } from "@/lib/fs";
import { cn } from "@/lib/utils";
import type { FileTreeNode } from "@/lib/types";
import { useFileStore } from "@/store/file-store";

export function FileTree(): JSX.Element {
  const files = useFileStore((state) => state.files);
  const activeFile = useFileStore((state) => state.activeFile);
  const openFile = useFileStore((state) => state.openFile);
  const createFile = useFileStore((state) => state.createFile);

  const tree = useMemo(() => buildFileTree(files), [files]);

  const handleCreate = (): void => {
    const input = window.prompt(
      "New file path (e.g. /src/new.ts):",
      "/src/new.ts",
    );
    if (!input) return;
    createFile(input, "");
  };

  return (
    <div className="flex h-full flex-col border-r border-border bg-panel">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border px-3 text-xs uppercase tracking-wider text-muted-foreground">
        <span>Explorer</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleCreate}
          aria-label="Create file"
          title="Create file"
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="px-1 py-2">
          {tree.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              No files yet. Click <span className="font-mono">+</span> to create one.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {tree.map((node) => (
                <FileTreeEntry
                  key={node.path}
                  node={node}
                  depth={0}
                  activePath={activeFile}
                  onSelect={openFile}
                />
              ))}
            </ul>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

interface FileTreeEntryProps {
  node: FileTreeNode;
  depth: number;
  activePath: string;
  onSelect: (path: string) => void;
}

function FileTreeEntry({
  node,
  depth,
  activePath,
  onSelect,
}: FileTreeEntryProps): JSX.Element {
  const [expanded, setExpanded] = useState(true);
  const indent = { paddingLeft: `${depth * 12 + 8}px` };

  if (node.type === "directory") {
    const DirIcon = expanded ? FolderOpen : Folder;
    const Chevron = expanded ? ChevronDown : ChevronRight;
    return (
      <li>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex w-full items-center gap-1 rounded-sm py-1 text-left text-sm text-foreground/80 hover:bg-muted/60"
          style={indent}
        >
          <Chevron className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <DirIcon className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span className="truncate">{node.name}</span>
        </button>
        {expanded && node.children.length > 0 && (
          <ul className="space-y-0.5">
            {node.children.map((child) => (
              <FileTreeEntry
                key={child.path}
                node={child}
                depth={depth + 1}
                activePath={activePath}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const isActive = node.path === activePath;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(node.path)}
        className={cn(
          "flex w-full items-center gap-1 rounded-sm py-1 text-left text-sm transition-colors",
          isActive
            ? "bg-accent text-accent-foreground"
            : "text-foreground/80 hover:bg-muted/60",
        )}
        style={indent}
      >
        <span className="w-3.5 shrink-0" aria-hidden />
        <FileIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}
