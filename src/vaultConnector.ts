/**
 * Obsidian Vault 连接器 —— 使用 File System Access API
 * 让用户选择本地 Vault 目录，直接写入 .md 文件到对应子目录
 */

// ── IndexedDB 持久化 directoryHandle ──

const DB_NAME = "vibe-vault-connector";
const DB_VERSION = 1;
const STORE_NAME = "handles";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDirectoryHandle(
  handle: FileSystemDirectoryHandle
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(handle, "vaultHandle");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    db.close();
  });
}

export async function loadDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get("vaultHandle");
      req.onsuccess = () => {
        const handle = req.result as FileSystemDirectoryHandle | undefined;
        resolve(handle || null);
        db.close();
      };
      req.onerror = () => {
        resolve(null);
        db.close();
      };
    });
  } catch {
    return null;
  }
}

export async function clearDirectoryHandle(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete("vaultHandle");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

// ── 检查权限 ──

export async function checkHandlePermission(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  // Verify we still have readwrite permission
  const opts = { mode: "readwrite" as const };
  // File System Access API: queryPermission / requestPermission
  const h = handle as any;
  if (typeof h.queryPermission === "function") {
    const result = await h.queryPermission(opts);
    if (result === "granted") return true;
    const reqResult = await h.requestPermission(opts);
    return reqResult === "granted";
  }
  // Some browsers don't support per-handle permission queries; assume granted
  return true;
}

// ── 选择 Vault 目录 ──

export async function pickVaultDirectory(): Promise<FileSystemDirectoryHandle | null> {
  if (!("showDirectoryPicker" in window)) {
    alert(
      "当前浏览器不支持文件系统访问 API。\n" +
      "请使用 Chrome / Edge 浏览器，或使用「导出 ZIP」作为替代方案。"
    );
    return null;
  }

  try {
    const win = window as any;
    const handle = await win.showDirectoryPicker({
      mode: "readwrite",
      startIn: "documents",
    } as any);
    // Verify permission
    const hasPermission = await checkHandlePermission(handle);
    if (!hasPermission) {
      alert("需要写入权限才能直接在 Obsidian Vault 中创建文件。");
      return null;
    }
    await saveDirectoryHandle(handle);
    // Also save metadata
    await saveVaultMetadata(handle.name);
    return handle;
  } catch (err: any) {
    if (err.name === "AbortError") return null; // User cancelled
    console.error("Failed to pick vault directory:", err);
    return null;
  }
}

// ── Vault 元数据 ──

interface VaultMetadata {
  vaultName: string;
  connectedAt: string;
  lastSyncAt?: string;
}

export async function saveVaultMetadata(vaultName: string): Promise<void> {
  const meta: VaultMetadata = {
    vaultName,
    connectedAt: new Date().toISOString(),
    lastSyncAt: new Date().toISOString(),
  };
  localStorage.setItem("vibe_vault_metadata", JSON.stringify(meta));
}

export function getVaultMetadata(): VaultMetadata | null {
  const raw = localStorage.getItem("vibe_vault_metadata");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function disconnectVault(): void {
  localStorage.removeItem("vibe_vault_metadata");
  clearDirectoryHandle();
}

// ── 辅助：确保子目录存在 ──

async function ensureDirectory(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<FileSystemDirectoryHandle> {
  const parts = path.split("/").filter(Boolean);
  let current = root;
  for (const part of parts) {
    current = await current.getDirectoryHandle(part, { create: true });
  }
  return current;
}

// ── 写入单个文件 ──

export async function writeFileToVault(
  handle: FileSystemDirectoryHandle,
  relativePath: string,  // e.g. "05-Post-Training/PPO-DPO/DPO损失函数.md"
  content: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const pathParts = relativePath.split("/");
    const fileName = pathParts.pop()!;
    const dirPath = pathParts.join("/");

    const dir = dirPath
      ? await ensureDirectory(handle, dirPath)
      : handle;

    const fileHandle = await dir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "写入失败" };
  }
}

// ── 批量写入 ──

export interface VaultWriteResult {
  filePath: string;
  success: boolean;
  error?: string;
}

export async function writeMultipleToVault(
  handle: FileSystemDirectoryHandle,
  files: Array<{ path: string; content: string }>
): Promise<VaultWriteResult[]> {
  const results: VaultWriteResult[] = [];
  for (const file of files) {
    const result = await writeFileToVault(handle, file.path, file.content);
    results.push({ filePath: file.path, ...result });
  }
  return results;
}

// ── 更新同步时间 ──

export async function updateLastSyncTime(): Promise<void> {
  const meta = getVaultMetadata();
  if (meta) {
    meta.lastSyncAt = new Date().toISOString();
    localStorage.setItem("vibe_vault_metadata", JSON.stringify(meta));
  }
}
