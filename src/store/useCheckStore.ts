import { create } from "zustand";
import type {
  Annotation,
  BehaviorCheck,
  CheckRecord,
  ComplianceResult,
  CheckItem,
  BatchCheckRecord,
  BatchWorkspaceState,
  BatchSummary,
} from "@/types";
import { runComplianceCheck, COMPLIANCE_RULES } from "@/utils/compliance";
import {
  compressImageDataUrl,
  estimateDataUrlSizeKB,
} from "@/utils/imageCompression";

const STORAGE_KEY = "tapcheck_records";
const BATCH_STORAGE_KEY = "tapcheck_batch_records";
const BATCH_WORKSPACE_KEY = "tapcheck_batch_workspace";
const WORKSPACE_KEY = "tapcheck_workspace";

export type ToastType = "info" | "success" | "warning" | "error";

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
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

function loadRecords(): CheckRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecords(records: CheckRecord[]): boolean {
  return safeSetItem(STORAGE_KEY, JSON.stringify(records));
}

function loadBatchRecords(): BatchCheckRecord[] {
  try {
    const raw = localStorage.getItem(BATCH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBatchRecords(records: BatchCheckRecord[]): boolean {
  return safeSetItem(BATCH_STORAGE_KEY, JSON.stringify(records));
}

function loadBatchWorkspace(): BatchWorkspaceState | null {
  try {
    const raw = localStorage.getItem(BATCH_WORKSPACE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveBatchWorkspace(workspace: BatchWorkspaceState | null): boolean {
  if (workspace) {
    return safeSetItem(BATCH_WORKSPACE_KEY, JSON.stringify(workspace));
  } else {
    localStorage.removeItem(BATCH_WORKSPACE_KEY);
    return true;
  }
}

interface PersistedWorkspace {
  imageDataUrl: string;
  imageName: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  currentTool: "closeButton" | "hotspot" | null;
  behavior: BehaviorCheck;
  result: ComplianceResult | null;
}

function loadWorkspace(): PersistedWorkspace | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveWorkspace(ws: PersistedWorkspace | null): boolean {
  if (ws && ws.imageDataUrl) {
    return safeSetItem(WORKSPACE_KEY, JSON.stringify(ws));
  } else {
    localStorage.removeItem(WORKSPACE_KEY);
    return true;
  }
}

interface WorkspaceState {
  imageFile: File | null;
  imageDataUrl: string;
  imageName: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  currentTool: "closeButton" | "hotspot" | null;
  behavior: BehaviorCheck;
  result: ComplianceResult | null;
}

interface CheckStore {
  workspace: WorkspaceState;
  records: CheckRecord[];
  batchWorkspace: BatchWorkspaceState | null;
  batchRecords: BatchCheckRecord[];
  toast: ToastState;

  setImage: (
    file: File,
    dataUrl: string,
    width: number,
    height: number,
  ) => void;
  clearImage: () => void;
  setCurrentTool: (tool: "closeButton" | "hotspot" | null) => void;
  addAnnotation: (annotation: Annotation) => void;
  removeAnnotation: (id: string) => void;
  clearAnnotations: () => void;
  updateBehavior: (partial: Partial<BehaviorCheck>) => void;
  runCheck: () => void;
  saveRecord: () => void;
  deleteRecord: (id: string) => void;
  resetWorkspace: () => void;
  loadRecordToWorkspace: (record: CheckRecord) => void;
  compressAndSaveWorkspace: () => Promise<void>;

  initBatchWorkspace: () => void;
  addBatchImages: (
    files: Array<{
      file: File;
      dataUrl: string;
      width: number;
      height: number;
    }>,
  ) => void;
  removeBatchItem: (id: string) => void;
  replaceBatchItem: (
    id: string,
    data: {
      file: File;
      dataUrl: string;
      width: number;
      height: number;
    },
  ) => void;
  setBatchCurrentIndex: (index: number) => void;
  setBatchCurrentTool: (tool: "closeButton" | "hotspot" | null) => void;
  addBatchAnnotation: (annotation: Annotation) => void;
  removeBatchAnnotation: (id: string) => void;
  clearBatchAnnotations: () => void;
  updateBatchBehavior: (partial: Partial<BehaviorCheck>) => void;
  runBatchItemCheck: () => void;
  runAllBatchChecks: () => void;
  saveBatchRecord: () => void;
  clearBatchWorkspace: () => void;
  deleteBatchRecord: (id: string) => void;
  getBatchSummary: () => BatchSummary | null;
  getFailedItems: () => CheckItem[];
  compressAndSaveBatchWorkspace: () => Promise<void>;

  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
  hideToast: () => void;
}

const defaultBehavior: BehaviorCheck = {
  autoCountdown: false,
  shakeJump: false,
  countdownOver3s: false,
  closeButtonClear: false,
};

const persistedWorkspace = loadWorkspace();

const defaultWorkspace: WorkspaceState = {
  imageFile: null,
  imageDataUrl: persistedWorkspace?.imageDataUrl ?? "",
  imageName: persistedWorkspace?.imageName ?? "",
  imageWidth: persistedWorkspace?.imageWidth ?? 0,
  imageHeight: persistedWorkspace?.imageHeight ?? 0,
  annotations: persistedWorkspace?.annotations ?? [],
  currentTool: persistedWorkspace?.currentTool ?? null,
  behavior: persistedWorkspace?.behavior ?? { ...defaultBehavior },
  result: persistedWorkspace?.result ?? null,
};

function persistWorkspace(ws: WorkspaceState): boolean {
  return saveWorkspace({
    imageDataUrl: ws.imageDataUrl,
    imageName: ws.imageName,
    imageWidth: ws.imageWidth,
    imageHeight: ws.imageHeight,
    annotations: ws.annotations,
    currentTool: ws.currentTool,
    behavior: ws.behavior,
    result: ws.result,
  });
}

const createCheckItem = (
  file: File,
  dataUrl: string,
  width: number,
  height: number,
): CheckItem => ({
  id: crypto.randomUUID(),
  imageName: file.name,
  imageDataUrl: dataUrl,
  imageWidth: width,
  imageHeight: height,
  annotations: [],
  behavior: { ...defaultBehavior },
  result: null,
  checked: false,
});

export const useCheckStore = create<CheckStore>((set, get) => ({
  workspace: { ...defaultWorkspace },
  records: loadRecords(),
  batchWorkspace: loadBatchWorkspace(),
  batchRecords: loadBatchRecords(),
  toast: { message: "", type: "info", visible: false },

  showToast: (message, type = "info", durationMs = 3000) => {
    set({ toast: { message, type, visible: true } });
    if (durationMs > 0) {
      window.setTimeout(() => {
        set((s) =>
          s.toast.visible ? { toast: { ...s.toast, visible: false } } : s,
        );
      }, durationMs);
    }
  },

  hideToast: () => {
    set((s) => ({ toast: { ...s.toast, visible: false } }));
  },

  setImage: (file, dataUrl, width, height) =>
    set((s) => {
      const ws = {
        ...s.workspace,
        imageFile: file,
        imageDataUrl: dataUrl,
        imageName: file.name,
        imageWidth: width,
        imageHeight: height,
        annotations: [],
        result: null,
      };
      const ok = persistWorkspace(ws);
      if (!ok) {
        get().showToast("图片可能过大，正在自动压缩…", "warning");
        queueMicrotask(() => get().compressAndSaveWorkspace());
      }
      return { workspace: ws };
    }),

  clearImage: () =>
    set((s) => {
      const ws = {
        ...s.workspace,
        imageFile: null,
        imageDataUrl: "",
        imageName: "",
        imageWidth: 0,
        imageHeight: 0,
        annotations: [],
        result: null,
      };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  setCurrentTool: (tool) =>
    set((s) => {
      const ws = { ...s.workspace, currentTool: tool };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  addAnnotation: (annotation) =>
    set((s) => {
      const ws = {
        ...s.workspace,
        annotations: [...s.workspace.annotations, annotation],
        result: null,
      };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  removeAnnotation: (id) =>
    set((s) => {
      const ws = {
        ...s.workspace,
        annotations: s.workspace.annotations.filter((a) => a.id !== id),
        result: null,
      };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  clearAnnotations: () =>
    set((s) => {
      const ws = { ...s.workspace, annotations: [], result: null };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  updateBehavior: (partial) =>
    set((s) => {
      const ws = {
        ...s.workspace,
        behavior: { ...s.workspace.behavior, ...partial },
        result: null,
      };
      persistWorkspace(ws);
      return { workspace: ws };
    }),

  runCheck: () => {
    const { workspace } = get();
    if (!workspace.imageDataUrl) return;
    const result = runComplianceCheck(
      workspace.annotations,
      workspace.behavior,
      workspace.imageWidth,
      workspace.imageHeight,
    );
    const ws = { ...workspace, result };
    persistWorkspace(ws);
    set({ workspace: ws });
  },

  saveRecord: () => {
    const { workspace, records, showToast } = get();
    if (!workspace.imageDataUrl || !workspace.result) {
      showToast("请先完成自查再保存", "warning");
      return;
    }
    const record: CheckRecord = {
      id: crypto.randomUUID(),
      imageName: workspace.imageName,
      imageDataUrl: workspace.imageDataUrl,
      imageWidth: workspace.imageWidth,
      imageHeight: workspace.imageHeight,
      annotations: workspace.annotations,
      behavior: { ...workspace.behavior },
      result: { ...workspace.result },
      createdAt: Date.now(),
    };
    const updated = [record, ...records];
    const ok = saveRecords(updated);
    if (!ok) {
      showToast("保存失败：本地存储空间不足，正在自动压缩后重试…", "error");
      (async () => {
        try {
          const compressed = await compressImageDataUrl(record.imageDataUrl, {
            targetSizeKB: 1500,
          });
          const compressedRecord = { ...record, imageDataUrl: compressed };
          const retry = [compressedRecord, ...records];
          const ok2 = saveRecords(retry);
          if (ok2) {
            set({ records: retry });
            get().showToast("已压缩图片并保存成功", "success");
          } else {
            get().showToast(
              "压缩后仍无法保存，请删除部分历史记录后重试",
              "error",
            );
          }
        } catch {
          get().showToast("压缩失败，无法保存记录", "error");
        }
      })();
      return;
    }
    set({ records: updated });
    showToast("已保存到历史记录", "success");
  },

  deleteRecord: (id) => {
    const updated = get().records.filter((r) => r.id !== id);
    saveRecords(updated);
    set({ records: updated });
    get().showToast("记录已删除", "info");
  },

  resetWorkspace: () => {
    saveWorkspace(null);
    set({
      workspace: {
        ...defaultWorkspace,
        behavior: { ...defaultBehavior },
        imageDataUrl: "",
        imageName: "",
        imageWidth: 0,
        imageHeight: 0,
        annotations: [],
        result: null,
        imageFile: null,
        currentTool: null,
      },
    });
  },

  loadRecordToWorkspace: (record) => {
    const ws: WorkspaceState = {
      imageFile: null,
      imageDataUrl: record.imageDataUrl,
      imageName: record.imageName,
      imageWidth: record.imageWidth,
      imageHeight: record.imageHeight,
      annotations: record.annotations,
      currentTool: null,
      behavior: { ...record.behavior },
      result: { ...record.result },
    };
    persistWorkspace(ws);
    set({ workspace: ws });
  },

  compressAndSaveWorkspace: async () => {
    const { workspace } = get();
    if (!workspace.imageDataUrl) return;
    const sizeKB = estimateDataUrlSizeKB(workspace.imageDataUrl);
    if (sizeKB < 1800) {
      persistWorkspace(workspace);
      return;
    }
    try {
      const compressed = await compressImageDataUrl(workspace.imageDataUrl, {
        targetSizeKB: 1500,
      });
      set((s) => {
        const ws = { ...s.workspace, imageDataUrl: compressed };
        persistWorkspace(ws);
        return { workspace: ws };
      });
      get().showToast("已自动压缩草稿，可安全刷新页面", "success");
    } catch {
      get().showToast("压缩失败，建议更换更小的截图", "error");
    }
  },

  initBatchWorkspace: () => {
    const workspace: BatchWorkspaceState = {
      id: crypto.randomUUID(),
      name: `批量检查 ${new Date().toLocaleString("zh-CN")}`,
      items: [],
      currentIndex: 0,
      currentTool: null,
    };
    saveBatchWorkspace(workspace);
    set({ batchWorkspace: workspace });
  },

  addBatchImages: (files) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace) return;

    const newItems = files.map((f) =>
      createCheckItem(f.file, f.dataUrl, f.width, f.height),
    );
    const updated = {
      ...batchWorkspace,
      items: [...batchWorkspace.items, ...newItems],
    };
    const ok = saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
    if (!ok) {
      get().showToast("图片较大，正在自动压缩批量工作区…", "warning");
      queueMicrotask(() => get().compressAndSaveBatchWorkspace());
    }
  },

  removeBatchItem: (id) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace) return;

    const filtered = batchWorkspace.items.filter((i) => i.id !== id);
    const newIndex =
      batchWorkspace.currentIndex >= filtered.length
        ? Math.max(0, filtered.length - 1)
        : batchWorkspace.currentIndex;

    const updated = {
      ...batchWorkspace,
      items: filtered,
      currentIndex: newIndex,
    };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  replaceBatchItem: (id, data) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace) return;

    const items = batchWorkspace.items.map((i) =>
      i.id === id
        ? {
            ...i,
            imageName: data.file.name,
            imageDataUrl: data.dataUrl,
            imageWidth: data.width,
            imageHeight: data.height,
            annotations: [],
            result: null,
            checked: false,
          }
        : i,
    );
    const updated = { ...batchWorkspace, items };
    const ok = saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
    if (!ok) {
      get().showToast("图片较大，正在自动压缩…", "warning");
      queueMicrotask(() => get().compressAndSaveBatchWorkspace());
    }
  },

  setBatchCurrentIndex: (index) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || index < 0 || index >= batchWorkspace.items.length)
      return;

    const updated = {
      ...batchWorkspace,
      currentIndex: index,
      currentTool: null,
    };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  setBatchCurrentTool: (tool) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace) return;

    const updated = { ...batchWorkspace, currentTool: tool };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  addBatchAnnotation: (annotation) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = [...batchWorkspace.items];
    const current = { ...items[batchWorkspace.currentIndex] };
    current.annotations = [...current.annotations, annotation];
    current.result = null;
    current.checked = false;
    items[batchWorkspace.currentIndex] = current;

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  removeBatchAnnotation: (id) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = [...batchWorkspace.items];
    const current = { ...items[batchWorkspace.currentIndex] };
    current.annotations = current.annotations.filter((a) => a.id !== id);
    current.result = null;
    current.checked = false;
    items[batchWorkspace.currentIndex] = current;

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  clearBatchAnnotations: () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = [...batchWorkspace.items];
    const current = { ...items[batchWorkspace.currentIndex] };
    current.annotations = [];
    current.result = null;
    current.checked = false;
    items[batchWorkspace.currentIndex] = current;

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  updateBatchBehavior: (partial) => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = [...batchWorkspace.items];
    const current = { ...items[batchWorkspace.currentIndex] };
    current.behavior = { ...current.behavior, ...partial };
    current.result = null;
    current.checked = false;
    items[batchWorkspace.currentIndex] = current;

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  runBatchItemCheck: () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = [...batchWorkspace.items];
    const current = { ...items[batchWorkspace.currentIndex] };
    const result = runComplianceCheck(
      current.annotations,
      current.behavior,
      current.imageWidth,
      current.imageHeight,
    );
    current.result = result;
    current.checked = true;
    items[batchWorkspace.currentIndex] = current;

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  runAllBatchChecks: () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;

    const items = batchWorkspace.items.map((item) => {
      if (item.checked && item.result) return item;
      const result = runComplianceCheck(
        item.annotations,
        item.behavior,
        item.imageWidth,
        item.imageHeight,
      );
      return { ...item, result, checked: true };
    });

    const updated = { ...batchWorkspace, items };
    saveBatchWorkspace(updated);
    set({ batchWorkspace: updated });
  },

  saveBatchRecord: () => {
    const { batchWorkspace, batchRecords, showToast } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) {
      showToast("工作区为空，无法保存", "warning");
      return;
    }

    const checkedItems = batchWorkspace.items.filter((i) => i.checked);
    if (checkedItems.length === 0) {
      showToast("请先完成至少一张截图的自查", "warning");
      return;
    }

    const record: BatchCheckRecord = {
      id: batchWorkspace.id,
      name: batchWorkspace.name,
      items: batchWorkspace.items.map((i) => ({ ...i })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [record, ...batchRecords.filter((r) => r.id !== record.id)];
    const ok = saveBatchRecords(updated);
    if (!ok) {
      showToast("保存失败：图片过多或过大，正在自动压缩后重试…", "error");
      (async () => {
        try {
          const compressedItems = await Promise.all(
            record.items.map(async (item) => {
              const sizeKB = estimateDataUrlSizeKB(item.imageDataUrl);
              if (sizeKB > 1200) {
                const compressed = await compressImageDataUrl(
                  item.imageDataUrl,
                  {
                    targetSizeKB: 1000,
                  },
                );
                return { ...item, imageDataUrl: compressed };
              }
              return item;
            }),
          );
          const compressedRecord = { ...record, items: compressedItems };
          const retry = [
            compressedRecord,
            ...batchRecords.filter((r) => r.id !== record.id),
          ];
          const ok2 = saveBatchRecords(retry);
          if (ok2) {
            set({ batchRecords: retry });
            get().showToast("已压缩图片并保存成功", "success");
          } else {
            get().showToast(
              "压缩后仍无法保存，请删除部分历史记录后重试",
              "error",
            );
          }
        } catch {
          get().showToast("压缩失败，无法保存批量记录", "error");
        }
      })();
      return;
    }
    set({ batchRecords: updated });
    showToast("批量记录已保存", "success");
  },

  clearBatchWorkspace: () => {
    saveBatchWorkspace(null);
    set({ batchWorkspace: null });
  },

  deleteBatchRecord: (id) => {
    const updated = get().batchRecords.filter((r) => r.id !== id);
    saveBatchRecords(updated);
    set({ batchRecords: updated });
    get().showToast("批量记录已删除", "info");
  },

  compressAndSaveBatchWorkspace: async () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return;
    try {
      const compressedItems = await Promise.all(
        batchWorkspace.items.map(async (item) => {
          const sizeKB = estimateDataUrlSizeKB(item.imageDataUrl);
          if (sizeKB > 1500) {
            const compressed = await compressImageDataUrl(item.imageDataUrl, {
              targetSizeKB: 1200,
            });
            return { ...item, imageDataUrl: compressed };
          }
          return item;
        }),
      );
      const updated = { ...batchWorkspace, items: compressedItems };
      saveBatchWorkspace(updated);
      set({ batchWorkspace: updated });
      get().showToast("已自动压缩工作区，可安全刷新页面", "success");
    } catch {
      get().showToast("压缩失败，建议删除或更换较大的截图", "error");
    }
  },

  getBatchSummary: () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace || batchWorkspace.items.length === 0) return null;

    const { items } = batchWorkspace;
    const totalItems = items.length;
    const checkedCount = items.filter((i) => i.checked).length;
    const passCount = items.filter(
      (i) => i.checked && i.result?.overallPass,
    ).length;
    const failCount = items.filter(
      (i) => i.checked && !i.result?.overallPass,
    ).length;
    const pendingCount = totalItems - checkedCount;
    const overallPassRate = checkedCount > 0 ? passCount / checkedCount : 0;

    const issueCounts: Record<string, number> = {};
    items.forEach((item) => {
      if (!item.checked || !item.result) return;
      COMPLIANCE_RULES.forEach((rule) => {
        if (!(item.result![rule.key] as boolean)) {
          issueCounts[rule.id] = (issueCounts[rule.id] || 0) + 1;
        }
      });
    });

    const topIssues = Object.entries(issueCounts)
      .map(([ruleId, count]) => {
        const rule = COMPLIANCE_RULES.find((r) => r.id === ruleId);
        return {
          ruleId,
          label: rule?.label || ruleId,
          count,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalItems,
      checkedCount,
      passCount,
      failCount,
      pendingCount,
      overallPassRate,
      topIssues,
    };
  },

  getFailedItems: () => {
    const { batchWorkspace } = get();
    if (!batchWorkspace) return [];
    return batchWorkspace.items.filter(
      (i) => i.checked && !i.result?.overallPass,
    );
  },
}));
