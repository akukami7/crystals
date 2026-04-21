"use client";

import { useCallback } from "react";

import { useChatStore } from "@/store/chat-store";
import { useFileStore } from "@/store/file-store";
import type { ChatRequestPayload } from "@/lib/types";

interface SendMessageArgs {
  message: string;
}

export function useChatStream(): {
  sendMessage: (args: SendMessageArgs) => Promise<void>;
  abort: () => void;
  isStreaming: boolean;
  error: string | null;
} {
  const isStreaming = useChatStore((state) => state.isStreaming);
  const error = useChatStore((state) => state.error);

  const sendMessage = useCallback(async ({ message }: SendMessageArgs) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    const chat = useChatStore.getState();
    if (chat.isStreaming) return;

    const fileState = useFileStore.getState();
    const selectionText = fileState.selection?.text ?? "";

    const payload: ChatRequestPayload = {
      message: trimmed,
      files: fileState.files.map((file) => ({
        path: file.path,
        content: file.content,
      })),
      activeFile: fileState.activeFile,
      selection: selectionText.length > 0 ? selectionText : undefined,
    };

    chat.appendUserMessage(trimmed);
    const assistant = chat.beginAssistantMessage();

    const controller = new AbortController();
    chat.setStreaming(true, controller);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let detail = `Request failed with status ${response.status}`;
        try {
          const json = (await response.json()) as { error?: string };
          if (json?.error) detail = json.error;
        } catch {
          /* response was not JSON — keep the default detail */
        }
        throw new Error(detail);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          const text = decoder.decode(value, { stream: true });
          if (text.length > 0) {
            useChatStore.getState().appendAssistantChunk(assistant.id, text);
          }
        }
      }
      const flush = decoder.decode();
      if (flush.length > 0) {
        useChatStore.getState().appendAssistantChunk(assistant.id, flush);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        useChatStore
          .getState()
          .appendAssistantChunk(assistant.id, "\n\n_[response cancelled]_");
      } else {
        const messageText =
          err instanceof Error ? err.message : "Unknown streaming error";
        useChatStore.getState().setError(messageText);
        useChatStore
          .getState()
          .appendAssistantChunk(assistant.id, `\n\n_Error: ${messageText}_`);
      }
    } finally {
      useChatStore.getState().finishAssistantMessage(assistant.id);
      // Only clear streaming state if this request's controller is still the
      // active one. Otherwise an abort-then-resend (where the user cancels an
      // in-flight stream and immediately fires a new one synchronously) would
      // have its state wiped by the *previous* request's `finally`, leaving
      // the new stream un-abortable.
      if (useChatStore.getState().abortController === controller) {
        useChatStore.getState().setStreaming(false, null);
      }
    }
  }, []);

  const abort = useCallback(() => {
    useChatStore.getState().abortStreaming();
  }, []);

  return { sendMessage, abort, isStreaming, error };
}
