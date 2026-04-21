"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import type { OnChange, OnMount } from "@monaco-editor/react";
import type * as MonacoNS from "monaco-editor";

import { languageForPath } from "@/lib/fs";
import { useFileStore } from "@/store/file-store";

const Monaco = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Loading editor…
      </div>
    ),
  },
);

export function MonacoEditor(): JSX.Element {
  const activeFile = useFileStore((state) => state.activeFile);
  const files = useFileStore((state) => state.files);
  const updateFileContent = useFileStore((state) => state.updateFileContent);
  const setCursor = useFileStore((state) => state.setCursor);
  const setSelection = useFileStore((state) => state.setSelection);

  const editorRef = useRef<MonacoNS.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof MonacoNS | null>(null);
  const modelCache = useRef<Map<string, MonacoNS.editor.ITextModel>>(new Map());

  const file = files.find((entry) => entry.path === activeFile);

  const handleMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;

      editor.onDidChangeCursorPosition((event) => {
        setCursor({
          line: event.position.lineNumber,
          column: event.position.column,
        });
      });

      editor.onDidChangeCursorSelection((event) => {
        const model = editor.getModel();
        if (!model) {
          setSelection(null);
          return;
        }
        const selection = event.selection;
        if (
          selection.startLineNumber === selection.endLineNumber &&
          selection.startColumn === selection.endColumn
        ) {
          setSelection(null);
          return;
        }
        setSelection({
          text: model.getValueInRange(selection),
          startLine: selection.startLineNumber,
          startColumn: selection.startColumn,
          endLine: selection.endLineNumber,
          endColumn: selection.endColumn,
        });
      });
    },
    [setCursor, setSelection],
  );

  const handleChange: OnChange = useCallback(
    (value) => {
      if (value === undefined) return;
      updateFileContent(activeFile, value);
    },
    [activeFile, updateFileContent],
  );

  // Keep an editor model per file path so undo/redo and view state survive
  // tab switches. Whenever the active path changes, swap the editor's model.
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor || !file) return;

    const cache = modelCache.current;
    const uri = monaco.Uri.parse(`inmemory://workspace${file.path}`);
    let model = cache.get(file.path);
    if (!model) {
      const existing = monaco.editor.getModel(uri);
      model =
        existing ??
        monaco.editor.createModel(file.content, languageForPath(file.path), uri);
      cache.set(file.path, model);
    }
    if (model.getValue() !== file.content) {
      model.setValue(file.content);
    }
    if (editor.getModel() !== model) {
      editor.setModel(model);
    }
  }, [file]);

  // Dispose cached models for files that have been removed from the store.
  useEffect(() => {
    const paths = new Set(files.map((entry) => entry.path));
    const cache = modelCache.current;
    for (const [path, model] of cache) {
      if (!paths.has(path)) {
        model.dispose();
        cache.delete(path);
      }
    }
  }, [files]);

  useEffect(() => {
    const cache = modelCache.current;
    return () => {
      for (const model of cache.values()) {
        model.dispose();
      }
      cache.clear();
    };
  }, []);

  if (!file) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Open a file from the explorer to start editing.
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <Monaco
        key={file.path}
        height="100%"
        theme="vs-dark"
        defaultLanguage={languageForPath(file.path)}
        defaultValue={file.content}
        path={file.path}
        onMount={handleMount}
        onChange={handleChange}
        options={{
          fontFamily:
            "JetBrains Mono, Menlo, Consolas, Liberation Mono, monospace",
          fontSize: 13,
          lineHeight: 20,
          minimap: { enabled: false },
          smoothScrolling: true,
          cursorBlinking: "smooth",
          scrollBeyondLastLine: false,
          renderLineHighlight: "all",
          tabSize: 2,
          wordWrap: "on",
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
          stickyScroll: { enabled: false },
        }}
      />
    </div>
  );
}
