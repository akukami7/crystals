"use client";

import { useCallback, useRef, useState } from "react";
import { Send, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useFileStore } from "@/store/file-store";
import { basename } from "@/lib/fs";

interface ChatComposerProps {
  onSend: (message: string) => void | Promise<void>;
  onAbort: () => void;
  isStreaming: boolean;
}

export function ChatComposer({
  onSend,
  onAbort,
  isStreaming,
}: ChatComposerProps): JSX.Element {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeFile = useFileStore((state) => state.activeFile);
  const selection = useFileStore((state) => state.selection);

  const submit = useCallback(async () => {
    const trimmed = value.trim();
    if (!trimmed || isStreaming) return;
    setValue("");
    await onSend(trimmed);
    textareaRef.current?.focus();
  }, [value, isStreaming, onSend]);

  return (
    <div className="border-t border-border bg-panel p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="truncate">
          Context: <span className="font-mono">{basename(activeFile) || "—"}</span>
          {selection
            ? ` · selection (${selection.text.length} chars)`
            : ""}
        </span>
      </div>
      <div className="flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
          }}
          rows={3}
          placeholder="Ask Crystals about your workspace…  (Enter to send, Shift+Enter for newline)"
          className="min-h-[72px] flex-1"
          disabled={isStreaming}
        />
        {isStreaming ? (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            onClick={onAbort}
            aria-label="Stop streaming"
            title="Stop"
          >
            <Square className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="button"
            size="icon"
            onClick={() => {
              void submit();
            }}
            disabled={value.trim().length === 0}
            aria-label="Send message"
            title="Send"
          >
            <Send className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
