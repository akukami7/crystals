"use client";

import { create } from "zustand";
import type { ChatMessage } from "@/lib/types";

interface ChatStoreState {
  messages: ChatMessage[];
  /** True while a request is in-flight or streaming. */
  isStreaming: boolean;
  /** Last transport/API error, for surfacing to the user. */
  error: string | null;
  /** AbortController for the current streaming request, if any. */
  abortController: AbortController | null;
}

interface ChatStoreActions {
  appendUserMessage: (content: string) => ChatMessage;
  beginAssistantMessage: () => ChatMessage;
  appendAssistantChunk: (id: string, chunk: string) => void;
  finishAssistantMessage: (id: string) => void;
  setError: (error: string | null) => void;
  setStreaming: (streaming: boolean, controller?: AbortController | null) => void;
  abortStreaming: () => void;
  clear: () => void;
}

export type ChatStore = ChatStoreState & ChatStoreActions;

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  error: null,
  abortController: null,

  appendUserMessage: (content) => {
    const message: ChatMessage = {
      id: makeId(),
      role: "user",
      content,
      createdAt: Date.now(),
    };
    set((state) => ({ messages: [...state.messages, message], error: null }));
    return message;
  },

  beginAssistantMessage: () => {
    const message: ChatMessage = {
      id: makeId(),
      role: "assistant",
      content: "",
      streaming: true,
      createdAt: Date.now(),
    };
    set((state) => ({ messages: [...state.messages, message] }));
    return message;
  },

  appendAssistantChunk: (id, chunk) => {
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, content: message.content + chunk } : message,
      ),
    }));
  },

  finishAssistantMessage: (id) => {
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, streaming: false } : message,
      ),
    }));
  },

  setError: (error) => set({ error }),

  setStreaming: (streaming, controller = null) =>
    set({ isStreaming: streaming, abortController: controller }),

  abortStreaming: () => {
    const { abortController } = get();
    abortController?.abort();
    set({ isStreaming: false, abortController: null });
  },

  clear: () => set({ messages: [], error: null }),
}));
