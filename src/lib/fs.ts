import type { FileTreeNode, VirtualFile } from "./types";

/** Normalize a path to always start with `/` and collapse duplicate slashes. */
export function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) return "/";
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+/g, "/");
}

export function basename(path: string): string {
  const normalized = normalizePath(path);
  const segments = normalized.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "";
}

export function dirname(path: string): string {
  const normalized = normalizePath(path);
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length <= 1) return "/";
  return `/${segments.slice(0, -1).join("/")}`;
}

/** Map a file path to a Monaco language id via its extension. */
export function languageForPath(path: string): string {
  const name = basename(path).toLowerCase();
  const dot = name.lastIndexOf(".");
  const ext = dot === -1 ? "" : name.slice(dot + 1);
  switch (ext) {
    case "ts":
    case "mts":
    case "cts":
      return "typescript";
    case "tsx":
      return "typescript";
    case "js":
    case "mjs":
    case "cjs":
      return "javascript";
    case "jsx":
      return "javascript";
    case "json":
      return "json";
    case "md":
    case "markdown":
      return "markdown";
    case "css":
      return "css";
    case "scss":
    case "sass":
      return "scss";
    case "html":
    case "htm":
      return "html";
    case "yml":
    case "yaml":
      return "yaml";
    case "py":
      return "python";
    case "rs":
      return "rust";
    case "go":
      return "go";
    case "java":
      return "java";
    case "sh":
    case "bash":
      return "shell";
    case "sql":
      return "sql";
    case "xml":
      return "xml";
    case "toml":
      return "ini";
    default:
      return "plaintext";
  }
}

/**
 * Build a hierarchical tree structure from a flat list of files, sorting
 * directories before files and both alphabetically within each level.
 */
export function buildFileTree(files: VirtualFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];

  const ensureDirectory = (
    parent: FileTreeNode[],
    name: string,
    path: string,
  ): FileTreeNode[] => {
    const existing = parent.find(
      (node) => node.type === "directory" && node.name === name,
    );
    if (existing && existing.type === "directory") {
      return existing.children;
    }
    const dir: FileTreeNode = {
      type: "directory",
      name,
      path,
      children: [],
    };
    parent.push(dir);
    return dir.children;
  };

  for (const file of files) {
    const normalized = normalizePath(file.path);
    const segments = normalized.split("/").filter(Boolean);
    if (segments.length === 0) continue;

    let cursor = root;
    let currentPath = "";
    for (let i = 0; i < segments.length - 1; i++) {
      const segment = segments[i];
      currentPath += `/${segment}`;
      cursor = ensureDirectory(cursor, segment, currentPath);
    }
    const fileName = segments[segments.length - 1];
    cursor.push({
      type: "file",
      name: fileName,
      path: normalized,
    });
  }

  const sortNodes = (nodes: FileTreeNode[]): void => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.type === "directory") sortNodes(node.children);
    }
  };
  sortNodes(root);
  return root;
}

/** Render a file tree as a plain-text ASCII tree for inclusion in prompts. */
export function renderAsciiTree(nodes: FileTreeNode[]): string {
  const lines: string[] = [];
  const walk = (items: FileTreeNode[], prefix: string): void => {
    items.forEach((node, index) => {
      const isLast = index === items.length - 1;
      const branch = isLast ? "└── " : "├── ";
      lines.push(
        `${prefix}${branch}${node.name}${node.type === "directory" ? "/" : ""}`,
      );
      if (node.type === "directory") {
        const nextPrefix = prefix + (isLast ? "    " : "│   ");
        walk(node.children, nextPrefix);
      }
    });
  };
  walk(nodes, "");
  return lines.join("\n");
}
