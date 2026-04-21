export interface VirtualFile {
  /** Absolute path inside the virtual workspace, e.g. `/src/index.ts`. */
  path: string;
  /** Current in-memory contents of the file. */
  content: string;
}

export interface EditorSelection {
  /** The selected text, or an empty string when there is no active selection. */
  text: string;
  /** 1-based line number where the selection starts. */
  startLine: number;
  /** 1-based column where the selection starts. */
  startColumn: number;
  /** 1-based line number where the selection ends. */
  endLine: number;
  /** 1-based column where the selection ends. */
  endColumn: number;
}

export interface CursorPosition {
  line: number;
  column: number;
}

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  /** True while the assistant is actively streaming tokens into this message. */
  streaming?: boolean;
  /** Monotonic client-side timestamp, used for stable ordering. */
  createdAt: number;
}

export interface ChatRequestPayload {
  message: string;
  files: VirtualFile[];
  activeFile: string;
  selection?: string;
}

/** A node in the hierarchical file tree rendered by `<FileTree />`. */
export type FileTreeNode =
  | {
      type: "directory";
      name: string;
      path: string;
      children: FileTreeNode[];
    }
  | {
      type: "file";
      name: string;
      path: string;
    };
