"use client";

import { Bot, User } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ChatMessage as ChatMessageType } from "@/lib/types";

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps): JSX.Element {
  const isUser = message.role === "user";
  const Icon = isUser ? User : Bot;

  return (
    <div
      className={cn(
        "flex gap-3 border-b border-border/60 px-4 py-3",
        isUser ? "bg-transparent" : "bg-muted/20",
      )}
    >
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground",
          isUser ? "bg-background" : "bg-primary/10 text-primary",
        )}
        aria-hidden
      >
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {isUser ? "You" : "Crystals"}
        </div>
        <MessageBody content={message.content} streaming={message.streaming} />
      </div>
    </div>
  );
}

function MessageBody({
  content,
  streaming,
}: {
  content: string;
  streaming?: boolean;
}): JSX.Element {
  if (!content && streaming) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="inline-flex h-2 w-2 animate-caret-blink rounded-full bg-primary" />
        Thinking…
      </div>
    );
  }

  return (
    <div className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-foreground/90">
      {content}
      {streaming && (
        <span
          className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[2px] animate-caret-blink bg-primary"
          aria-hidden
        />
      )}
    </div>
  );
}
