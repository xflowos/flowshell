/**
 * localfs.ts — thin wrapper over the browser File System Access API.
 * Not WASI proper, but the closest "real local FS" primitive the web
 * gives us today. Chromium-based browsers only; Firefox/Safari will
 * report unsupported and callers should degrade to the mock tree.
 *
 * Later this file is the seam for a Tauri/host bridge that swaps in
 * real sshfs / mnt access.
 */

export interface LocalEntry {
  name: string;
  kind: "file" | "directory";
  handle: FileSystemHandle;
  size?: number;
}

export function isSupported(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

let currentDir: FileSystemDirectoryHandle | null = null;

export async function pickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  if (!isSupported()) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const h = await (window as any).showDirectoryPicker({ mode: "read" });
  currentDir = h;
  return h;
}

export async function pickFile(): Promise<File | null> {
  if (!isSupported()) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [h] = await (window as any).showOpenFilePicker({ multiple: false });
  return h ? await h.getFile() : null;
}

export function getCurrentDir(): FileSystemDirectoryHandle | null {
  return currentDir;
}

export async function listDir(dir: FileSystemDirectoryHandle): Promise<LocalEntry[]> {
  const out: LocalEntry[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for await (const [name, handle] of (dir as any).entries() as AsyncIterable<[string, FileSystemHandle]>) {
    if (handle.kind === "file") {
      try {
        const f = await (handle as FileSystemFileHandle).getFile();
        out.push({ name, kind: "file", handle, size: f.size });
      } catch {
        out.push({ name, kind: "file", handle });
      }
    } else {
      out.push({ name, kind: "directory", handle });
    }
  }
  out.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return out;
}

export async function readFileText(handle: FileSystemFileHandle): Promise<string> {
  const f = await handle.getFile();
  return await f.text();
}

/** xdg-open-ish: open a URL in a new tab or a new window. */
export function openTab(url: string): boolean {
  const w = window.open(url, "_blank", "noopener,noreferrer");
  return !!w;
}

export function openWindow(url: string): boolean {
  const w = window.open(url, "_blank", "noopener,noreferrer,popup,width=1024,height=720");
  return !!w;
}
