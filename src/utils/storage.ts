import type {
  Annotation,
  BehaviorCheck,
  CheckRecord,
  ComplianceResult,
  BatchCheckRecord,
  BatchWorkspaceState,
} from "@/types";

const STORAGE_KEY = "tapcheck_records";
const BATCH_STORAGE_KEY = "tapcheck_batch_records";
const BATCH_WORKSPACE_KEY = "tapcheck_batch_workspace";
const WORKSPACE_KEY = "tapcheck_workspace";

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

function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn(`localStorage 写入失败 (key: ${key})，可能存储空间已满`, e);
    return false;
  }
}

function safeGetItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn(`localStorage 删除失败 (key: ${key})`, e);
  }
}

export function loadRecords(): CheckRecord[] {
  return safeGetItem<CheckRecord[]>(STORAGE_KEY, []);
}

export function saveRecords(records: CheckRecord[]): boolean {
  return safeSetItem(STORAGE_KEY, JSON.stringify(records));
}

export function loadBatchRecords(): BatchCheckRecord[] {
  return safeGetItem<BatchCheckRecord[]>(BATCH_STORAGE_KEY, []);
}

export function saveBatchRecords(records: BatchCheckRecord[]): boolean {
  return safeSetItem(BATCH_STORAGE_KEY, JSON.stringify(records));
}

export function loadBatchWorkspace(): BatchWorkspaceState | null {
  return safeGetItem<BatchWorkspaceState | null>(BATCH_WORKSPACE_KEY, null);
}

export function saveBatchWorkspace(
  workspace: BatchWorkspaceState | null,
): boolean {
  if (workspace) {
    return safeSetItem(BATCH_WORKSPACE_KEY, JSON.stringify(workspace));
  } else {
    safeRemoveItem(BATCH_WORKSPACE_KEY);
    return true;
  }
}

export function loadWorkspace(): PersistedWorkspace | null {
  return safeGetItem<PersistedWorkspace | null>(WORKSPACE_KEY, null);
}

export function saveWorkspace(ws: PersistedWorkspace | null): boolean {
  if (ws && ws.imageDataUrl) {
    return safeSetItem(WORKSPACE_KEY, JSON.stringify(ws));
  } else {
    safeRemoveItem(WORKSPACE_KEY);
    return true;
  }
}
