import type {
  Annotation,
  BehaviorCheck,
  CheckRecord,
  ComplianceResult,
  BatchCheckRecord,
  BatchWorkspaceState,
} from "@/types";

export const STORAGE_VERSION = 1;

export const STORAGE_KEYS = {
  records: "tapcheck_records",
  batchRecords: "tapcheck_batch_records",
  batchWorkspace: "tapcheck_batch_workspace",
  workspace: "tapcheck_workspace",
  version: "tapcheck_storage_version",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export interface PersistedWorkspace {
  imageDataUrl: string;
  imageName: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  currentTool: "closeButton" | "hotspot" | null;
  behavior: BehaviorCheck;
  result: ComplianceResult | null;
}

export interface StorageOperationResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
}

function logWarn(key: string, message: string, error?: unknown): void {
  if (error) {
    console.warn(`[storage:${key}] ${message}`, error);
  } else {
    console.warn(`[storage:${key}] ${message}`);
  }
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    logWarn(key, "写入失败，可能存储空间已满", e);
    return false;
  }
}

export function safeGetItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (e) {
    logWarn(key, "读取或解析失败，返回默认值", e);
    return fallback;
  }
}

export function safeRemoveItem(key: string): boolean {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    logWarn(key, "删除失败", e);
    return false;
  }
}

export function saveJson<T>(key: string, data: T): boolean {
  return safeSetItem(key, JSON.stringify(data));
}

export function loadJson<T>(key: string, fallback: T): T {
  return safeGetItem<T>(key, fallback);
}

export function saveOrRemove<T>(key: string, data: T | null): boolean {
  if (data === null || data === undefined) {
    return safeRemoveItem(key);
  }
  return saveJson(key, data);
}

let storageInitialized = false;

export function ensureStorageInitialized(): void {
  if (!storageInitialized) {
    storageInitialized = true;
    initStorageVersion();
  }
}

export function initStorageVersion(): void {
  storageInitialized = true;
  const existing = safeGetItem<number | null>(STORAGE_KEYS.version, null);
  if (existing === null) {
    safeSetItem(STORAGE_KEYS.version, String(STORAGE_VERSION));
  }
}

export function getStorageVersion(): number {
  ensureStorageInitialized();
  const raw = safeGetItem<string | null>(STORAGE_KEYS.version, null);
  if (raw === null) return 0;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function loadRecords(): CheckRecord[] {
  ensureStorageInitialized();
  return safeGetItem<CheckRecord[]>(STORAGE_KEYS.records, []);
}

export function saveRecords(records: CheckRecord[]): boolean {
  ensureStorageInitialized();
  return safeSetItem(STORAGE_KEYS.records, JSON.stringify(records));
}

export function loadBatchRecords(): BatchCheckRecord[] {
  ensureStorageInitialized();
  return safeGetItem<BatchCheckRecord[]>(STORAGE_KEYS.batchRecords, []);
}

export function saveBatchRecords(records: BatchCheckRecord[]): boolean {
  ensureStorageInitialized();
  return safeSetItem(STORAGE_KEYS.batchRecords, JSON.stringify(records));
}

export function loadBatchWorkspace(): BatchWorkspaceState | null {
  ensureStorageInitialized();
  return safeGetItem<BatchWorkspaceState | null>(
    STORAGE_KEYS.batchWorkspace,
    null,
  );
}

export function saveBatchWorkspace(
  workspace: BatchWorkspaceState | null,
): boolean {
  ensureStorageInitialized();
  if (workspace) {
    return safeSetItem(STORAGE_KEYS.batchWorkspace, JSON.stringify(workspace));
  } else {
    safeRemoveItem(STORAGE_KEYS.batchWorkspace);
    return true;
  }
}

export function loadWorkspace(): PersistedWorkspace | null {
  ensureStorageInitialized();
  return safeGetItem<PersistedWorkspace | null>(STORAGE_KEYS.workspace, null);
}

export function saveWorkspace(ws: PersistedWorkspace | null): boolean {
  ensureStorageInitialized();
  if (ws && ws.imageDataUrl) {
    return safeSetItem(STORAGE_KEYS.workspace, JSON.stringify(ws));
  } else {
    safeRemoveItem(STORAGE_KEYS.workspace);
    return true;
  }
}

export interface StorageStats {
  version: number;
  recordCount: number;
  batchRecordCount: number;
  hasWorkspace: boolean;
  hasBatchWorkspace: boolean;
}

export function getStorageStats(): StorageStats {
  ensureStorageInitialized();
  return {
    version: getStorageVersion(),
    recordCount: loadRecords().length,
    batchRecordCount: loadBatchRecords().length,
    hasWorkspace: loadWorkspace() !== null,
    hasBatchWorkspace: loadBatchWorkspace() !== null,
  };
}
