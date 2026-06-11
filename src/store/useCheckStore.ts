import { create } from "zustand";
import type {
  Annotation,
  BehaviorCheck,
  CheckRecord,
  ComplianceResult,
} from "@/types";
import { runComplianceCheck } from "@/utils/compliance";

const STORAGE_KEY = "tapcheck_records";

function loadRecords(): CheckRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecords(records: CheckRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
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
}

const defaultBehavior: BehaviorCheck = {
  autoCountdown: false,
  shakeJump: false,
  countdownOver3s: false,
  closeButtonClear: false,
};

const defaultWorkspace: WorkspaceState = {
  imageFile: null,
  imageDataUrl: "",
  imageName: "",
  imageWidth: 0,
  imageHeight: 0,
  annotations: [],
  currentTool: null,
  behavior: { ...defaultBehavior },
  result: null,
};

export const useCheckStore = create<CheckStore>((set, get) => ({
  workspace: { ...defaultWorkspace },
  records: loadRecords(),

  setImage: (file, dataUrl, width, height) =>
    set((s) => ({
      workspace: {
        ...s.workspace,
        imageFile: file,
        imageDataUrl: dataUrl,
        imageName: file.name,
        imageWidth: width,
        imageHeight: height,
        annotations: [],
        result: null,
      },
    })),

  clearImage: () =>
    set((s) => ({
      workspace: {
        ...s.workspace,
        imageFile: null,
        imageDataUrl: "",
        imageName: "",
        imageWidth: 0,
        imageHeight: 0,
        annotations: [],
        result: null,
      },
    })),

  setCurrentTool: (tool) =>
    set((s) => ({ workspace: { ...s.workspace, currentTool: tool } })),

  addAnnotation: (annotation) =>
    set((s) => ({
      workspace: {
        ...s.workspace,
        annotations: [...s.workspace.annotations, annotation],
        result: null,
      },
    })),

  removeAnnotation: (id) =>
    set((s) => ({
      workspace: {
        ...s.workspace,
        annotations: s.workspace.annotations.filter((a) => a.id !== id),
        result: null,
      },
    })),

  clearAnnotations: () =>
    set((s) => ({
      workspace: { ...s.workspace, annotations: [], result: null },
    })),

  updateBehavior: (partial) =>
    set((s) => ({
      workspace: {
        ...s.workspace,
        behavior: { ...s.workspace.behavior, ...partial },
        result: null,
      },
    })),

  runCheck: () => {
    const { workspace } = get();
    if (!workspace.imageDataUrl) return;
    const result = runComplianceCheck(
      workspace.annotations,
      workspace.behavior,
      workspace.imageWidth,
      workspace.imageHeight,
    );
    set((s) => ({ workspace: { ...s.workspace, result } }));
  },

  saveRecord: () => {
    const { workspace, records } = get();
    if (!workspace.imageDataUrl || !workspace.result) return;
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
    saveRecords(updated);
    set({ records: updated });
  },

  deleteRecord: (id) => {
    const updated = get().records.filter((r) => r.id !== id);
    saveRecords(updated);
    set({ records: updated });
  },

  resetWorkspace: () =>
    set({
      workspace: { ...defaultWorkspace, behavior: { ...defaultBehavior } },
    }),

  loadRecordToWorkspace: (record) =>
    set({
      workspace: {
        imageFile: null,
        imageDataUrl: record.imageDataUrl,
        imageName: record.imageName,
        imageWidth: record.imageWidth,
        imageHeight: record.imageHeight,
        annotations: record.annotations,
        currentTool: null,
        behavior: { ...record.behavior },
        result: { ...record.result },
      },
    }),
}));
