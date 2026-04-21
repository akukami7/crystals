"use client";

import { ChatPanel } from "@/components/chat/ChatPanel";
import { EditorStatusBar } from "@/components/editor/EditorStatusBar";
import { EditorTabs } from "@/components/editor/EditorTabs";
import { MonacoEditor } from "@/components/editor/MonacoEditor";
import { FileTree } from "@/components/file-tree/FileTree";
import { SplitLayout } from "@/components/layout/SplitLayout";

export function Workspace(): JSX.Element {
  return (
    <div className="flex h-screen w-screen flex-col bg-background text-foreground">
      <header className="flex h-9 shrink-0 items-center border-b border-border bg-panel px-3">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="text-xs font-semibold uppercase tracking-widest">
            Crystals
          </span>
          <span className="text-xs text-muted-foreground">
            · AI code editor
          </span>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <SplitLayout
          left={
            <div className="flex h-full">
              <div className="w-60 shrink-0">
                <FileTree />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <EditorTabs />
                <div className="min-h-0 flex-1">
                  <MonacoEditor />
                </div>
                <EditorStatusBar />
              </div>
            </div>
          }
          right={<ChatPanel />}
        />
      </div>
    </div>
  );
}
