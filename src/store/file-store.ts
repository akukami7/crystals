"use client";

import { create } from "zustand";
import type { CursorPosition, EditorSelection, VirtualFile } from "@/lib/types";
import { normalizePath } from "@/lib/fs";

const INITIAL_FILES: VirtualFile[] = [
  {
    path: "/src/index.ts",
    content: `import { greet } from "./utils";

const name = process.argv[2] ?? "world";
console.log(greet(name));
`,
  },
  {
    path: "/src/utils.ts",
    content: `/**
 * Compose a friendly greeting for \`name\`.
 */
export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

/**
 * Sum an arbitrary list of numbers.
 */
export function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}
`,
  },
  {
    path: "/README.md",
    content: `# Scratchpad

This is a sample project loaded into Crystals. Try editing files, switching
tabs, or asking the AI to refactor something in \`src/utils.ts\`.
`,
  },
];

interface FileStoreState {
  files: VirtualFile[];
  activeFile: string;
  /** Paths of files that are open as tabs, in display order. */
  openTabs: string[];
  /** Current cursor position in the active editor, if known. */
  cursor: CursorPosition | null;
  /** Current selection inside the active editor, or `null` for no selection. */
  selection: EditorSelection | null;
}

interface FileStoreActions {
  setActiveFile: (path: string) => void;
  openFile: (path: string) => void;
  closeTab: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  createFile: (path: string, content?: string) => void;
  setCursor: (cursor: CursorPosition | null) => void;
  setSelection: (selection: EditorSelection | null) => void;
  getActiveFile: () => VirtualFile | undefined;
}

export type FileStore = FileStoreState & FileStoreActions;

const initialActive = INITIAL_FILES[0]?.path ?? "/untitled.txt";

export const useFileStore = create<FileStore>((set, get) => ({
  files: INITIAL_FILES,
  activeFile: initialActive,
  openTabs: [initialActive],
  cursor: null,
  selection: null,

  setActiveFile: (path) => {
    const normalized = normalizePath(path);
    set((state) => {
      if (!state.files.some((file) => file.path === normalized)) return state;
      const openTabs = state.openTabs.includes(normalized)
        ? state.openTabs
        : [...state.openTabs, normalized];
      return {
        activeFile: normalized,
        openTabs,
        // Reset selection when switching files — it references the old buffer.
        selection: null,
        cursor: null,
      };
    });
  },

  openFile: (path) => {
    const normalized = normalizePath(path);
    set((state) => {
      if (!state.files.some((file) => file.path === normalized)) return state;
      if (state.activeFile === normalized && state.openTabs.includes(normalized)) {
        return state;
      }
      const openTabs = state.openTabs.includes(normalized)
        ? state.openTabs
        : [...state.openTabs, normalized];
      return {
        openTabs,
        activeFile: normalized,
        selection: null,
        cursor: null,
      };
    });
  },

  closeTab: (path) => {
    const normalized = normalizePath(path);
    set((state) => {
      const index = state.openTabs.indexOf(normalized);
      if (index === -1) return state;
      const openTabs = state.openTabs.filter((tab) => tab !== normalized);
      let activeFile = state.activeFile;
      if (activeFile === normalized) {
        // Prefer the tab to the right; otherwise fall back to the left
        // neighbour or the first remaining tab. When no tabs remain, leave
        // `activeFile` empty so the editor shows its empty state — do NOT
        // fall back to `state.files[0]?.path`, which would resurrect the
        // just-closed file or jump to an unrelated file that isn't tabbed.
        const fallback = openTabs[index] ?? openTabs[index - 1] ?? openTabs[0] ?? "";
        activeFile = fallback;
      }
      return {
        openTabs,
        activeFile,
        selection: null,
        cursor: null,
      };
    });
  },

  updateFileContent: (path, content) => {
    const normalized = normalizePath(path);
    set((state) => ({
      files: state.files.map((file) =>
        file.path === normalized ? { ...file, content } : file,
      ),
    }));
  },

  createFile: (path, content = "") => {
    const normalized = normalizePath(path);
    set((state) => {
      if (state.files.some((file) => file.path === normalized)) return state;
      return {
        files: [...state.files, { path: normalized, content }],
        openTabs: state.openTabs.includes(normalized)
          ? state.openTabs
          : [...state.openTabs, normalized],
        activeFile: normalized,
        selection: null,
        cursor: null,
      };
    });
  },

  setCursor: (cursor) => set({ cursor }),

  setSelection: (selection) => set({ selection }),

  getActiveFile: () => {
    const { files, activeFile } = get();
    return files.find((file) => file.path === activeFile);
  },
}));
