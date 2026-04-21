"use client";

import { useEffect, useRef } from "react";
import { Sparkles, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChatStream } from "@/hooks/use-chat-stream";
import { useChatStore } from "@/store/chat-store";

import { ChatComposer } from "./ChatComposer";
import { ChatMessage } from "./ChatMessage";

export function ChatPanel(): JSX.Element {
  const messages = useChatStore((state) => state.messages);
  const clear = useChatStore((state) => state.clear);
  const { sendMessage, abort, isStreaming, error } = useChatStream();

  // Sentinel node placed after the last message; scrolled into view whenever
  // the messages array changes (new message added OR content appended during
  // streaming). This works regardless of which ancestor is the scroll
  // container — the browser walks upwards and scrolls the nearest one.
  const bottomRef = useRef<HTMLDivElement>(null);

  // Derive a compact signature that changes on every token so scrollIntoView
  // fires during streaming too, not just when a new message is pushed.
  const lastMessage = messages[messages.length - 1];
  const tailSignature = `${messages.length}:${lastMessage?.id ?? ""}:${
    lastMessage?.content.length ?? 0
  }`;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [tailSignature]);

  return (
    <div className="flex h-full flex-col border-l border-border bg-background">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-panel px-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          AI Chat
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={clear}
          disabled={messages.length === 0 || isStreaming}
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <ScrollArea className="flex-1">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            <div ref={bottomRef} aria-hidden />
          </div>
        )}
      </ScrollArea>
      {error && (
        <div className="border-t border-red-900/50 bg-red-950/40 px-4 py-2 text-xs text-red-200">
          {error}
        </div>
      )}
      <ChatComposer
        onSend={(message) => sendMessage({ message })}
        onAbort={abort}
        isStreaming={isStreaming}
      />
    </div>
  );
}

function EmptyState(): JSX.Element {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Sparkles className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">Ask about your workspace</h2>
        <p className="max-w-sm text-xs text-muted-foreground">
          Crystals can see every file in your explorer, the file you&apos;re
          editing, and any code you&apos;ve selected. Try asking it to refactor
          a function or explain a file.
        </p>
      </div>
    </div>
  );
}
