import type { VirtualFile } from "./types";
import { buildFileTree, renderAsciiTree } from "./fs";

export const SYSTEM_PROMPT = [
  "You are Crystals, an AI pair-programmer embedded directly inside the user's code editor.",
  "You have full read access to every file in the user's open workspace, the file they are currently focused on, and any code they have selected.",
  "",
  "Guidelines:",
  "- Always reason about the entire project context, not just the active file.",
  "- When the user has selected code, treat that selection as the primary subject of their question unless they say otherwise.",
  "- Prefer concise, production-quality answers. When returning code, use fenced code blocks annotated with the correct language.",
  "- If you propose edits, reference the file path explicitly (e.g. `src/index.ts`) so the user can locate them quickly.",
  "- Never fabricate files or APIs that are not present in the provided workspace.",
].join("\n");

const MAX_FILE_CHARACTERS = 20_000;

function truncateForPrompt(content: string): { body: string; truncated: boolean } {
  if (content.length <= MAX_FILE_CHARACTERS) {
    return { body: content, truncated: false };
  }
  return {
    body: content.slice(0, MAX_FILE_CHARACTERS),
    truncated: true,
  };
}

export interface BuildUserPromptArgs {
  message: string;
  files: VirtualFile[];
  activeFile: string;
  selection?: string;
}

/**
 * Produce the synthesized user message that is sent to the model. The prompt
 * always includes (in order):
 *
 *   1. The project file tree as an ASCII tree.
 *   2. Every file in the workspace, fenced with its path as the info string.
 *   3. A dedicated banner re-printing the *active* file.
 *   4. The current selection (when present).
 *   5. The user's actual message.
 */
export function buildUserPrompt({
  message,
  files,
  activeFile,
  selection,
}: BuildUserPromptArgs): string {
  const tree = buildFileTree(files);
  const sections: string[] = [];

  // Every fenced code block is pushed as a SINGLE section so that the
  // surrounding `sections.join("\n\n")` doesn't insert blank lines inside
  // the fence — that would corrupt the file's representation sent to the
  // model (e.g. making every file appear to start with a blank line).
  const fence = (hint: string, body: string): string =>
    ["```" + hint, body, "```"].join("\n");

  sections.push("## Project file tree");
  sections.push(fence("", renderAsciiTree(tree) || "(empty workspace)"));

  if (files.length > 0) {
    sections.push("## Project files");
    for (const file of files) {
      const { body, truncated } = truncateForPrompt(file.content);
      const parts = [
        `### ${file.path}`,
        fence(languageHintForPrompt(file.path), body),
      ];
      if (truncated) {
        parts.push(
          `_(file truncated to the first ${MAX_FILE_CHARACTERS} characters for this prompt)_`,
        );
      }
      sections.push(parts.join("\n"));
    }
  }

  const active = files.find((file) => file.path === activeFile);
  if (active) {
    sections.push(
      [
        "## ACTIVE FILE",
        `The user is currently focused on **${active.path}**. Its full contents are:`,
        fence(languageHintForPrompt(active.path), active.content),
      ].join("\n"),
    );
  }

  if (selection && selection.trim().length > 0) {
    sections.push(
      [
        "## Selected code",
        "The user has highlighted the following excerpt inside the active file:",
        fence(languageHintForPrompt(active?.path ?? activeFile), selection),
      ].join("\n"),
    );
  }

  sections.push(["## User message", message.trim()].join("\n"));

  return sections.join("\n\n");
}

/** Minimal language hint suitable for a fenced code block in the prompt. */
function languageHintForPrompt(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".ts") || lower.endsWith(".tsx") || lower.endsWith(".mts")) {
    return "ts";
  }
  if (lower.endsWith(".js") || lower.endsWith(".jsx") || lower.endsWith(".mjs")) {
    return "js";
  }
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".md")) return "md";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  if (lower.endsWith(".py")) return "py";
  if (lower.endsWith(".rs")) return "rs";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".java")) return "java";
  if (lower.endsWith(".sh") || lower.endsWith(".bash")) return "bash";
  if (lower.endsWith(".yml") || lower.endsWith(".yaml")) return "yaml";
  return "";
}
