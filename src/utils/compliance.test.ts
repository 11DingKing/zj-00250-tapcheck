import { describe, it, expect } from "vitest";
import type { Annotation, BehaviorCheck } from "@/types";
import {
  calcAreaByType,
  calcRatio,
  calcTypeRatio,
  calcCloseBtnRatio,
  calcHotspotRatio,
  isCloseBtnInCorner,
  runComplianceCheck,
  getFailCount,
  getFailedRules,
  getSeverity,
  getSeverityLabel,
  sortItemsBySeverity,
  getBatchSummary,
  getMostSevereItem,
  getFailedItems,
  COMPLIANCE_RULES,
} from "@/utils/compliance";

function makeAnn(
  partial: Partial<Annotation> &
    Pick<Annotation, "x" | "y" | "width" | "height" | "type">,
): Annotation {
  return {
    id: crypto.randomUUID(),
    ...partial,
  };
}

describe("compliance - 面积计算", () => {
  it("calcAreaByType 按类型计算总面积", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 0, y: 0, width: 10, height: 10 }),
      makeAnn({ type: "closeButton", x: 0, y: 0, width: 5, height: 5 }),
      makeAnn({ type: "hotspot", x: 0, y: 0, width: 100, height: 100 }),
    ];
    expect(calcAreaByType(annotations, "closeButton")).toBe(100 + 25);
    expect(calcAreaByType(annotations, "hotspot")).toBe(10000);
    expect(
      calcAreaByType(annotations, "closeButton") +
        calcAreaByType(annotations, "hotspot"),
    ).toBe(10125);
  });

  it("calcAreaByType 对负尺寸取绝对值", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 10, y: 10, width: -10, height: -10 }),
    ];
    expect(calcAreaByType(annotations, "closeButton")).toBe(100);
  });

  it("calcRatio 计算占比，处理零值", () => {
    expect(calcRatio(100, 100, 100)).toBe(0.01);
    expect(calcRatio(0, 100, 100)).toBe(0);
    expect(calcRatio(100, 0, 100)).toBe(0);
    expect(calcRatio(100, 100, 0)).toBe(0);
  });

  it("calcTypeRatio 组合计算", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "hotspot", x: 0, y: 0, width: 50, height: 50 }),
    ];
    expect(calcTypeRatio(annotations, "hotspot", 100, 100)).toBe(2500 / 10000);
  });

  it("calcCloseBtnRatio 与 calcHotspotRatio 结果正确", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 0, y: 0, width: 30, height: 40 }),
      makeAnn({ type: "hotspot", x: 0, y: 0, width: 100, height: 200 }),
    ];
    const imgW = 1000,
      imgH = 1000;
    expect(calcCloseBtnRatio(annotations, imgW, imgH)).toBe(1200 / 1_000_000);
    expect(calcHotspotRatio(annotations, imgW, imgH)).toBe(20000 / 1_000_000);
  });
});

describe("compliance - 关闭按钮位置", () => {
  const imgW = 400;
  const imgH = 300;
  const threshold = Math.min(imgW, imgH) * 0.25; // 75

  it("左上角区域识别", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 10, y: 10, width: 40, height: 40 }),
    ];
    expect(isCloseBtnInCorner(annotations, imgW, imgH)).toBe(true);
  });

  it("右上角区域识别", () => {
    const annotations: Annotation[] = [
      makeAnn({
        type: "closeButton",
        x: imgW - 60,
        y: 10,
        width: 40,
        height: 40,
      }),
    ];
    expect(isCloseBtnInCorner(annotations, imgW, imgH)).toBe(true);
  });

  it("左下角区域识别", () => {
    const annotations: Annotation[] = [
      makeAnn({
        type: "closeButton",
        x: 10,
        y: imgH - 60,
        width: 40,
        height: 40,
      }),
    ];
    expect(isCloseBtnInCorner(annotations, imgW, imgH)).toBe(true);
  });

  it("右下角区域识别", () => {
    const annotations: Annotation[] = [
      makeAnn({
        type: "closeButton",
        x: imgW - 60,
        y: imgH - 60,
        width: 40,
        height: 40,
      }),
    ];
    expect(isCloseBtnInCorner(annotations, imgW, imgH)).toBe(true);
  });

  it("中心位置不识别为角落", () => {
    const annotations: Annotation[] = [
      makeAnn({
        type: "closeButton",
        x: imgW / 2,
        y: imgH / 2,
        width: 40,
        height: 40,
      }),
    ];
    expect(isCloseBtnInCorner(annotations, imgW, imgH)).toBe(false);
    void threshold;
  });

  it("零尺寸图返回 false", () => {
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 0, y: 0, width: 10, height: 10 }),
    ];
    expect(isCloseBtnInCorner(annotations, 0, 100)).toBe(false);
    expect(isCloseBtnInCorner(annotations, 100, 0)).toBe(false);
  });
});

describe("compliance - runComplianceCheck 完整检查", () => {
  const defaultBehavior: BehaviorCheck = {
    autoCountdown: false,
    shakeJump: false,
    countdownOver3s: false,
    closeButtonClear: true,
  };

  function makePassingAnnotations(imgW: number, imgH: number): Annotation[] {
    return [
      makeAnn({
        type: "closeButton",
        x: 10,
        y: 10,
        width: Math.ceil(Math.sqrt(imgW * imgH * 0.005)),
        height: Math.ceil(Math.sqrt(imgW * imgH * 0.005)),
      }),
      makeAnn({
        type: "hotspot",
        x: 0,
        y: 0,
        width: Math.floor(imgW * 0.4),
        height: Math.floor(imgH * 0.4),
      }),
    ];
  }

  it("完全合规场景 overallPass 为 true", () => {
    const imgW = 1000,
      imgH = 1000;
    const result = runComplianceCheck(
      makePassingAnnotations(imgW, imgH),
      defaultBehavior,
      imgW,
      imgH,
    );
    expect(result.overallPass).toBe(true);
    expect(result.r1_closeBtnAreaRatio).toBe(true);
    expect(result.r2_closeBtnPosition).toBe(true);
    expect(result.r3_hotspotAreaRatio).toBe(true);
    expect(result.r4_noAutoCountdown).toBe(true);
    expect(result.r5_noShakeJump).toBe(true);
    expect(result.r6_countdownDuration).toBe(true);
    expect(result.r7_closeBtnClear).toBe(true);
  });

  it("关闭按钮过小 R1 失败", () => {
    const imgW = 1000,
      imgH = 1000;
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 10, y: 10, width: 1, height: 1 }),
    ];
    const result = runComplianceCheck(annotations, defaultBehavior, imgW, imgH);
    expect(result.r1_closeBtnAreaRatio).toBe(false);
    expect(result.overallPass).toBe(false);
  });

  it("跳转热区超过 50% R3 失败", () => {
    const imgW = 1000,
      imgH = 1000;
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 10, y: 10, width: 100, height: 100 }),
      makeAnn({ type: "hotspot", x: 0, y: 0, width: 800, height: 800 }),
    ];
    const result = runComplianceCheck(annotations, defaultBehavior, imgW, imgH);
    expect(result.r3_hotspotAreaRatio).toBe(false);
  });

  it("存在自动倒计时 R4 失败，但倒计时 >=3s 时 R6 通过", () => {
    const imgW = 1000,
      imgH = 1000;
    const behavior: BehaviorCheck = {
      ...defaultBehavior,
      autoCountdown: true,
      countdownOver3s: true,
    };
    const result = runComplianceCheck(
      makePassingAnnotations(imgW, imgH),
      behavior,
      imgW,
      imgH,
    );
    expect(result.r4_noAutoCountdown).toBe(false);
    expect(result.r6_countdownDuration).toBe(true);
  });

  it("存在自动倒计时且时长不足 R4 和 R6 都失败", () => {
    const imgW = 1000,
      imgH = 1000;
    const behavior: BehaviorCheck = {
      ...defaultBehavior,
      autoCountdown: true,
      countdownOver3s: false,
    };
    const result = runComplianceCheck(
      makePassingAnnotations(imgW, imgH),
      behavior,
      imgW,
      imgH,
    );
    expect(result.r4_noAutoCountdown).toBe(false);
    expect(result.r6_countdownDuration).toBe(false);
  });

  it("摇一摇 R5 失败", () => {
    const imgW = 1000,
      imgH = 1000;
    const behavior: BehaviorCheck = {
      ...defaultBehavior,
      shakeJump: true,
    };
    const result = runComplianceCheck(
      makePassingAnnotations(imgW, imgH),
      behavior,
      imgW,
      imgH,
    );
    expect(result.r5_noShakeJump).toBe(false);
  });

  it("关闭按钮不清晰 R7 失败", () => {
    const imgW = 1000,
      imgH = 1000;
    const behavior: BehaviorCheck = {
      ...defaultBehavior,
      closeButtonClear: false,
    };
    const result = runComplianceCheck(
      makePassingAnnotations(imgW, imgH),
      behavior,
      imgW,
      imgH,
    );
    expect(result.r7_closeBtnClear).toBe(false);
  });

  it("closeBtnRatio 和 hotspotRatio 数值正确", () => {
    const imgW = 1000,
      imgH = 1000;
    const annotations: Annotation[] = [
      makeAnn({ type: "closeButton", x: 0, y: 0, width: 100, height: 100 }),
      makeAnn({ type: "hotspot", x: 0, y: 0, width: 200, height: 300 }),
    ];
    const result = runComplianceCheck(annotations, defaultBehavior, imgW, imgH);
    expect(result.closeBtnRatio).toBe(10000 / 1_000_000);
    expect(result.hotspotRatio).toBe(60000 / 1_000_000);
  });
});

describe("compliance - 严重度与结果分析", () => {
  it("getFailCount 统计失败项数", () => {
    const result = runComplianceCheck(
      [],
      {
        autoCountdown: true,
        shakeJump: true,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      100,
      100,
    );
    const failCount = getFailCount(result);
    expect(failCount).toBeGreaterThan(0);
    expect(typeof failCount).toBe("number");
  });

  it("getFailedRules 返回失败的规则", () => {
    const result = runComplianceCheck(
      [],
      {
        autoCountdown: false,
        shakeJump: true,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      100,
      100,
    );
    const rules = getFailedRules(result);
    expect(Array.isArray(rules)).toBe(true);
    rules.forEach((r) => {
      expect(COMPLIANCE_RULES.find((cr) => cr.id === r.id)).toBeDefined();
      expect(result[r.key]).toBe(false);
    });
  });

  it("getSeverity 分级正确", () => {
    expect(getSeverity(0)).toBe("emerald");
    expect(getSeverity(1)).toBe("amber");
    expect(getSeverity(2)).toBe("amber");
    expect(getSeverity(3)).toBe("red");
    expect(getSeverity(7)).toBe("red");
  });

  it("getSeverityLabel 文本正确", () => {
    expect(getSeverityLabel(0)).toBe("合规");
    expect(getSeverityLabel(1)).toBe("轻微");
    expect(getSeverityLabel(2)).toBe("轻微");
    expect(getSeverityLabel(3)).toBe("较重");
    expect(getSeverityLabel(4)).toBe("较重");
    expect(getSeverityLabel(5)).toBe("严重");
  });

  it("sortItemsBySeverity 按失败数降序排列", () => {
    type CheckItem = Parameters<typeof sortItemsBySeverity>[0][number];
    const items: CheckItem[] = [
      {
        id: "a",
        imageName: "a",
        imageDataUrl: "",
        imageWidth: 100,
        imageHeight: 100,
        annotations: [],
        behavior: {
          autoCountdown: false,
          shakeJump: false,
          countdownOver3s: false,
          closeButtonClear: false,
        },
        result: runComplianceCheck(
          [],
          {
            autoCountdown: true,
            shakeJump: true,
            countdownOver3s: false,
            closeButtonClear: false,
          },
          100,
          100,
        ),
        checked: true,
      },
      {
        id: "b",
        imageName: "b",
        imageDataUrl: "",
        imageWidth: 100,
        imageHeight: 100,
        annotations: [],
        behavior: {
          autoCountdown: false,
          shakeJump: false,
          countdownOver3s: false,
          closeButtonClear: true,
        },
        result: runComplianceCheck(
          [],
          {
            autoCountdown: false,
            shakeJump: false,
            countdownOver3s: false,
            closeButtonClear: true,
          },
          1000,
          1000,
        ),
        checked: true,
      },
    ];
    const sorted = sortItemsBySeverity(items);
    expect(getFailCount(sorted[0].result!)).toBeGreaterThanOrEqual(
      getFailCount(sorted[1].result!),
    );
  });

  it("getBatchSummary 统计正确", () => {
    type CheckItem =
      NonNullable<ReturnType<typeof getBatchSummary>> extends never
        ? never
        : Parameters<typeof getBatchSummary>[0][number];
    const pass: CheckItem = {
      id: "1",
      imageName: "pass.png",
      imageDataUrl: "",
      imageWidth: 1000,
      imageHeight: 1000,
      annotations: [],
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: true,
      },
      result: runComplianceCheck(
        [
          makeAnn({
            type: "closeButton",
            x: 10,
            y: 10,
            width: 200,
            height: 200,
          }),
        ],
        {
          autoCountdown: false,
          shakeJump: false,
          countdownOver3s: false,
          closeButtonClear: true,
        },
        1000,
        1000,
      ),
      checked: true,
    };
    const pending: CheckItem = {
      id: "2",
      imageName: "pending.png",
      imageDataUrl: "",
      imageWidth: 100,
      imageHeight: 100,
      annotations: [],
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: null,
      checked: false,
    };
    const summary = getBatchSummary([pass, pending]);
    expect(summary).not.toBeNull();
    expect(summary!.totalItems).toBe(2);
    expect(summary!.checkedCount).toBe(1);
    expect(summary!.passCount).toBe(1);
    expect(summary!.failCount).toBe(0);
    expect(summary!.pendingCount).toBe(1);
    expect(summary!.overallPassRate).toBe(1);
    expect(getBatchSummary([])).toBeNull();
  });

  it("getMostSevereItem 返回最严重项", () => {
    type CheckItem = Parameters<typeof getMostSevereItem>[0][number];
    const fail: CheckItem = {
      id: "1",
      imageName: "fail.png",
      imageDataUrl: "",
      imageWidth: 100,
      imageHeight: 100,
      annotations: [],
      behavior: {
        autoCountdown: true,
        shakeJump: true,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: runComplianceCheck(
        [],
        {
          autoCountdown: true,
          shakeJump: true,
          countdownOver3s: false,
          closeButtonClear: false,
        },
        100,
        100,
      ),
      checked: true,
    };
    const pending: CheckItem = {
      id: "2",
      imageName: "pending.png",
      imageDataUrl: "",
      imageWidth: 100,
      imageHeight: 100,
      annotations: [],
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: null,
      checked: false,
    };
    expect(getMostSevereItem([pending])).toBeNull();
    expect(getMostSevereItem([fail, pending])).toBe(fail);
  });

  it("getFailedItems 只返回失败项", () => {
    type CheckItem = Parameters<typeof getFailedItems>[0][number];
    const fail: CheckItem = {
      id: "1",
      imageName: "fail.png",
      imageDataUrl: "",
      imageWidth: 100,
      imageHeight: 100,
      annotations: [],
      behavior: {
        autoCountdown: true,
        shakeJump: true,
        countdownOver3s: false,
        closeButtonClear: false,
      },
      result: runComplianceCheck(
        [],
        {
          autoCountdown: true,
          shakeJump: true,
          countdownOver3s: false,
          closeButtonClear: false,
        },
        100,
        100,
      ),
      checked: true,
    };
    const pass: CheckItem = {
      id: "2",
      imageName: "pass.png",
      imageDataUrl: "",
      imageWidth: 1000,
      imageHeight: 1000,
      annotations: [
        makeAnn({ type: "closeButton", x: 10, y: 10, width: 200, height: 200 }),
      ],
      behavior: {
        autoCountdown: false,
        shakeJump: false,
        countdownOver3s: false,
        closeButtonClear: true,
      },
      result: runComplianceCheck(
        [
          makeAnn({
            type: "closeButton",
            x: 10,
            y: 10,
            width: 200,
            height: 200,
          }),
        ],
        {
          autoCountdown: false,
          shakeJump: false,
          countdownOver3s: false,
          closeButtonClear: true,
        },
        1000,
        1000,
      ),
      checked: true,
    };
    expect(getFailedItems([fail, pass])).toHaveLength(1);
    expect(getFailedItems([fail, pass])[0].id).toBe("1");
  });
});
