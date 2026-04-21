import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { Stream } from "openai/streaming";
import type { ChatCompletionChunk } from "openai/resources/chat/completions";

import { buildUserPrompt, SYSTEM_PROMPT } from "@/lib/prompt";
import { createTextStream } from "@/lib/stream";
import type { ChatRequestPayload } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidPayload(payload: unknown): payload is ChatRequestPayload {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  if (typeof record.message !== "string") return false;
  if (typeof record.activeFile !== "string") return false;
  if (!Array.isArray(record.files)) return false;
  for (const file of record.files) {
    if (!file || typeof file !== "object") return false;
    const entry = file as Record<string, unknown>;
    if (typeof entry.path !== "string") return false;
    if (typeof entry.content !== "string") return false;
  }
  if (record.selection !== undefined && typeof record.selection !== "string") {
    return false;
  }
  return true;
}

export async function POST(request: Request): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  if (!isValidPayload(payload)) {
    return NextResponse.json(
      {
        error:
          "Request body must be { message: string, files: {path,content}[], activeFile: string, selection?: string }",
      },
      { status: 400 },
    );
  }

  const { message, files, activeFile, selection } = payload;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OPENAI_API_KEY is not configured on the server. Set it in .env.local and restart the dev server.",
      },
      { status: 500 },
    );
  }

  const client = new OpenAI({ apiKey });
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  const userPrompt = buildUserPrompt({ message, files, activeFile, selection });

  let completion: Stream<ChatCompletionChunk>;
  try {
    completion = await client.chat.completions.create({
      model,
      stream: true,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : "Unknown OpenAI error";
    return NextResponse.json({ error: messageText }, { status: 502 });
  }

  async function* tokens(): AsyncGenerator<string, void, void> {
    for await (const part of completion) {
      const delta = part.choices[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) {
        yield delta;
      }
    }
  }

  const stream = createTextStream(tokens());
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
