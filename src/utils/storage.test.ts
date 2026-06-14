/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type {
  CheckRecord,
  BatchCheckRecord,
  BatchWorkspaceState,
} from "@/types";
import {
  safeSetItem,
  safeGetItem,
  safeRemoveItem,
  saveJson,
  loadJson,
  saveOrRemove,
  loadRecords,
  saveRecords,
  loadBatchRecords,
  saveBatchRecords,
  loadWorkspace,
  saveWorkspace,
  loadBatchWorkspace,
  saveBatchWorkspace,
  getStorageVersion,
  initStorageVersion,
  getStorageStats,
  STORAGE_KEYS,
  STORAGE_VERSION,
  type PersistedWorkspace,
} from "@/utils/storage";

function makeRecord(partial: Partial<CheckRecord> = {}): CheckRecord {
  return {
    id: crypto.randomUUID(),
    imageName: "test.png",
    imageDataUrl: "data:image/png;base64,abc",
    imageWidth: 100,
    imageHeight: 100,
    annotations: [],
    behavior: {
      autoCountdown: false,
      shakeJump: false,
      countdownOver3s: false,
      closeButtonClear: false,
    },
    result: {
      r1_closeBtnAreaRatio: true,
      r2_closeBtnPosition: true,
      r3_hotspotAreaRatio: true,
      r4_noAutoCountdown: true,
      r5_noShakeJump: true,
      r6_countdownDuration: true,
      r7_closeBtnClear: true,
      overallPass: true,
      closeBtnRatio: 0.01,
      hotspotRatio: 0.1,
    },
    createdAt: Date.now(),
    ...partial,
  };
}

describe("storage - 基础操作", () => {
  beforeEach(() => {
    localStorage.clear();
    initStorageVersion();
  });

  it("safeSetItem 写入并返回 true", () => {
    expect(safeSetItem("foo", "bar")).toBe(true);
    expect(localStorage.getItem("foo")).toBe("bar");
  });

  it("safeGetItem 读取已有值", () => {
    localStorage.setItem("num", "42");
    expect(safeGetItem<number>("num", 0)).toBe(42);
  });

  it("safeGetItem 缺失时返回 fallback", () => {
    expect(safeGetItem<string>("missing", "default")).toBe("default");
  });

  it("safeGetItem 解析失败时返回 fallback 不抛错", () => {
    localStorage.setItem("bad", "not-json");
    expect(safeGetItem<string[]>("bad", [])).toEqual([]);
  });

  it("safeRemoveItem 删除成功返回 true", () => {
    localStorage.setItem("x", "1");
    expect(safeRemoveItem("x")).toBe(true);
    expect(localStorage.getItem("x")).toBeNull();
  });

  it("safeSetItem 捕获异常并返回 false", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    expect(safeSetItem("a", "b")).toBe(false);
    spy.mockRestore();
  });

  it("saveJson / loadJson 序列化与反序列化", () => {
    const data = { a: 1, b: ["x", "y"] };
    expect(saveJson("obj", data)).toBe(true);
    expect(loadJson("obj", { a: 0, b: [] as string[] })).toEqual(data);
  });

  it("saveOrRemove 空值触发删除", () => {
    localStorage.setItem("maybe", "value");
    expect(saveOrRemove("maybe", null)).toBe(true);
    expect(localStorage.getItem("maybe")).toBeNull();
    expect(saveOrRemove("maybe", { ok: true })).toBe(true);
    expect(loadJson<{ ok: boolean }>("maybe", { ok: false })).toEqual({
      ok: true,
    });
  });
});

describe("storage - 版本管理", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("未初始化时版本号为 0", () => {
    expect(getStorageVersion()).toBe(0);
  });

  it("initStorageVersion 写入当前版本", () => {
    initStorageVersion();
    expect(getStorageVersion()).toBe(STORAGE_VERSION);
    expect(localStorage.getItem(STORAGE_KEYS.version)).toBe(
      String(STORAGE_VERSION),
    );
  });

  it("重复初始化不会覆盖已存在版本", () => {
    localStorage.setItem(STORAGE_KEYS.version, "999");
    initStorageVersion();
    expect(getStorageVersion()).toBe(999);
  });

  it("非法版本号兜底为 0", () => {
    localStorage.setItem(STORAGE_KEYS.version, "not-a-number");
    expect(getStorageVersion()).toBe(0);
  });
});

describe("storage - 业务记录", () => {
  beforeEach(() => {
    localStorage.clear();
    initStorageVersion();
  });

  it("saveRecords / loadRecords 持久化单条记录", () => {
    const record = makeRecord({ imageName: "a.png" });
    expect(saveRecords([record])).toBe(true);
    const loaded = loadRecords();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].imageName).toBe("a.png");
    expect(loaded[0].id).toBe(record.id);
  });

  it("loadRecords 无数据时返回空数组", () => {
    expect(loadRecords()).toEqual([]);
  });

  it("saveBatchRecords / loadBatchRecords 批量记录", () => {
    const batchRec: BatchCheckRecord = {
      id: "batch-1",
      name: "测试批量",
      items: [],
      createdAt: 1,
      updatedAt: 2,
    };
    expect(saveBatchRecords([batchRec])).toBe(true);
    const loaded = loadBatchRecords();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe("batch-1");
  });

  it("saveWorkspace / loadWorkspace 工作区持久化", () => {
    const ws: PersistedWorkspace = {
      imageDataUrl: "data:img",
      imageName: "ws.png",
      imageWidth: 500,
      imageHeight: 800,
      annotations: [],
      currentTool: "closeButton",
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: true,
      },
      result: null,
    };
    expect(saveWorkspace(ws)).toBe(true);
    expect(loadWorkspace()).toEqual(ws);
  });

  it("saveWorkspace(null) 或空数据触发删除", () => {
    localStorage.setItem(STORAGE_KEYS.workspace, JSON.stringify({ foo: 1 }));
    expect(saveWorkspace(null)).toBe(true);
    expect(loadWorkspace()).toBeNull();

    const emptyWs: PersistedWorkspace = {
      imageDataUrl: "",
      imageName: "",
      imageWidth: 0,
      imageHeight: 0,
      annotations: [],
      currentTool: null,
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: null,
    };
    saveWorkspace(emptyWs);
    expect(loadWorkspace()).toBeNull();
  });

  it("saveBatchWorkspace / loadBatchWorkspace 批量工作区", () => {
    const bws: BatchWorkspaceState = {
      id: "bw-1",
      name: "批量",
      items: [],
      currentIndex: 0,
      currentTool: null,
    };
    expect(saveBatchWorkspace(bws)).toBe(true);
    expect(loadBatchWorkspace()?.id).toBe("bw-1");
  });

  it("saveBatchWorkspace(null) 删除批量工作区", () => {
    localStorage.setItem(
      STORAGE_KEYS.batchWorkspace,
      JSON.stringify({ id: "x" }),
    );
    expect(saveBatchWorkspace(null)).toBe(true);
    expect(loadBatchWorkspace()).toBeNull();
  });
});

describe("storage - 统计", () => {
  beforeEach(() => {
    localStorage.clear();
    initStorageVersion();
  });

  it("getStorageStats 返回完整统计", () => {
    const stats = getStorageStats();
    expect(stats.version).toBe(STORAGE_VERSION);
    expect(stats.recordCount).toBe(0);
    expect(stats.batchRecordCount).toBe(0);
    expect(stats.hasWorkspace).toBe(false);
    expect(stats.hasBatchWorkspace).toBe(false);

    saveRecords([makeRecord()]);
    const ws: PersistedWorkspace = {
      imageDataUrl: "data:xxx",
      imageName: "",
      imageWidth: 1,
      imageHeight: 1,
      annotations: [],
      currentTool: null,
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: null,
    };
    saveWorkspace(ws);
    const updated = getStorageStats();
    expect(updated.recordCount).toBe(1);
    expect(updated.hasWorkspace).toBe(true);
  });
});
