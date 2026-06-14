import type {
  Annotation,
  AnnotationType,
  BehaviorCheck,
  ComplianceResult,
  CheckItem,
  BatchSummary,
  ComplianceRule,
} from "@/types";

export function calcAreaByType(
  annotations: Annotation[],
  type: AnnotationType,
): number {
  return annotations
    .filter((a) => a.type === type)
    .reduce((sum, a) => sum + Math.abs(a.width * a.height), 0);
}

export function calcRatio(
  area: number,
  imageWidth: number,
  imageHeight: number,
): number {
  if (imageWidth === 0 || imageHeight === 0) return 0;
  const totalArea = imageWidth * imageHeight;
  if (totalArea === 0) return 0;
  return area / totalArea;
}

export function calcTypeRatio(
  annotations: Annotation[],
  type: AnnotationType,
  imageWidth: number,
  imageHeight: number,
): number {
  const area = calcAreaByType(annotations, type);
  return calcRatio(area, imageWidth, imageHeight);
}

export function calcCloseBtnRatio(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): number {
  return calcTypeRatio(annotations, "closeButton", imageWidth, imageHeight);
}

export function calcHotspotRatio(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): number {
  return calcTypeRatio(annotations, "hotspot", imageWidth, imageHeight);
}

export function isCloseBtnInCorner(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): boolean {
  if (imageWidth === 0 || imageHeight === 0) return false;
  const shortSide = Math.min(imageWidth, imageHeight);
  const threshold = shortSide * 0.25;
  const corners = [
    { x: 0, y: 0 },
    { x: imageWidth, y: 0 },
    { x: 0, y: imageHeight },
    { x: imageWidth, y: imageHeight },
  ];
  return annotations
    .filter((a) => a.type === "closeButton")
    .some((a) => {
      const cx = a.x + a.width / 2;
      const cy = a.y + a.height / 2;
      return corners.some((c) => {
        const dist = Math.sqrt((cx - c.x) ** 2 + (cy - c.y) ** 2);
        return dist < threshold;
      });
    });
}

export interface RuleCheckFn {
  (ctx: {
    annotations: Annotation[];
    behavior: BehaviorCheck;
    imageWidth: number;
    imageHeight: number;
    closeBtnRatio: number;
    hotspotRatio: number;
    inCorner: boolean;
  }): boolean;
}

export const COMPLIANCE_CHECKS: Array<{
  key: keyof Omit<
    ComplianceResult,
    "overallPass" | "closeBtnRatio" | "hotspotRatio"
  >;
  check: RuleCheckFn;
}> = [
  {
    key: "r1_closeBtnAreaRatio",
    check: ({ closeBtnRatio }) => closeBtnRatio >= 0.003,
  },
  { key: "r2_closeBtnPosition", check: ({ inCorner }) => inCorner },
  {
    key: "r3_hotspotAreaRatio",
    check: ({ hotspotRatio }) => hotspotRatio <= 0.5,
  },
  {
    key: "r4_noAutoCountdown",
    check: ({ behavior }) => !behavior.autoCountdown,
  },
  { key: "r5_noShakeJump", check: ({ behavior }) => !behavior.shakeJump },
  {
    key: "r6_countdownDuration",
    check: ({ behavior }) =>
      !behavior.autoCountdown || behavior.countdownOver3s,
  },
  {
    key: "r7_closeBtnClear",
    check: ({ behavior }) => behavior.closeButtonClear,
  },
];

export function runComplianceCheck(
  annotations: Annotation[],
  behavior: BehaviorCheck,
  imageWidth: number,
  imageHeight: number,
): ComplianceResult {
  const closeBtnRatio = calcCloseBtnRatio(annotations, imageWidth, imageHeight);
  const hotspotRatio = calcHotspotRatio(annotations, imageWidth, imageHeight);
  const inCorner = isCloseBtnInCorner(annotations, imageWidth, imageHeight);

  const ctx = {
    annotations,
    behavior,
    imageWidth,
    imageHeight,
    closeBtnRatio,
    hotspotRatio,
    inCorner,
  };

  const ruleResults = COMPLIANCE_CHECKS.reduce(
    (acc, { key, check }) => {
      acc[key] = check(ctx);
      return acc;
    },
    {} as Record<string, boolean>,
  ) as Omit<ComplianceResult, "overallPass" | "closeBtnRatio" | "hotspotRatio">;

  const overallPass = Object.values(ruleResults).every(Boolean);

  return {
    ...ruleResults,
    overallPass,
    closeBtnRatio,
    hotspotRatio,
  };
}

export const COMPLIANCE_RULES: ComplianceRule[] = [
  {
    id: "R1",
    label: "关闭按钮面积占屏比不低于 0.3%",
    description: "关闭按钮框选面积 / 整图面积 ≥ 0.3%",
    key: "r1_closeBtnAreaRatio",
  },
  {
    id: "R2",
    label: "关闭按钮位于屏幕四角区域",
    description: "关闭按钮框中心点距最近屏幕角距离 < 屏幕短边 25%",
    key: "r2_closeBtnPosition",
  },
  {
    id: "R3",
    label: "跳转热区面积占屏比不超过 50%",
    description: "跳转热区框选面积 / 整图面积 ≤ 50%",
    key: "r3_hotspotAreaRatio",
  },
  {
    id: "R4",
    label: "不存在自动倒计时跳转",
    description: "开屏页不应设置自动倒计时跳转行为",
    key: "r4_noAutoCountdown",
  },
  {
    id: "R5",
    label: "不存在摇一摇跳转",
    description: "开屏页不应设置摇一摇跳转行为",
    key: "r5_noShakeJump",
  },
  {
    id: "R6",
    label: "如存在倒计时，时长不低于3秒",
    description: "若存在倒计时跳转，倒计时时长应 ≥ 3秒",
    key: "r6_countdownDuration",
  },
  {
    id: "R7",
    label: "关闭按钮清晰可辨",
    description: "关闭按钮应清晰可见，用户易于识别和点击",
    key: "r7_closeBtnClear",
  },
];

export const CLOSE_BTN_RATIO_THRESHOLD = 0.003;
export const HOTSPOT_RATIO_THRESHOLD = 0.5;

export type Severity = "emerald" | "amber" | "red";

export function getFailCount(result: ComplianceResult): number {
  return COMPLIANCE_RULES.filter((r) => !(result[r.key] as boolean)).length;
}

export function getFailedRules(result: ComplianceResult): ComplianceRule[] {
  return COMPLIANCE_RULES.filter((r) => !(result[r.key] as boolean));
}

export function getSeverity(failCount: number): Severity {
  if (failCount === 0) return "emerald";
  if (failCount <= 2) return "amber";
  return "red";
}

export function getSeverityLabel(failCount: number): string {
  if (failCount === 0) return "合规";
  if (failCount <= 2) return "轻微";
  if (failCount <= 4) return "较重";
  return "严重";
}

export function sortItemsBySeverity(items: CheckItem[]): CheckItem[] {
  return [...items].sort((a, b) => {
    if (!a.result || !b.result) return 0;
    return getFailCount(b.result) - getFailCount(a.result);
  });
}

export function getBatchSummary(items: CheckItem[]): BatchSummary | null {
  if (items.length === 0) return null;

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
}

export function getMostSevereItem(items: CheckItem[]): CheckItem | null {
  const checkedItems = items.filter((i) => i.checked && i.result);
  if (checkedItems.length === 0) return null;

  const sorted = sortItemsBySeverity(checkedItems);
  const first = sorted[0];
  if (!first.result) return null;

  return getFailCount(first.result) > 0 ? first : null;
}

export function getMaxCloseBtnRatio(items: CheckItem[]): number {
  const checked = items.filter((i) => i.checked && i.result);
  if (checked.length === 0) return CLOSE_BTN_RATIO_THRESHOLD;
  return Math.max(
    CLOSE_BTN_RATIO_THRESHOLD,
    ...checked.map((i) => i.result!.closeBtnRatio),
  );
}

export function getMaxHotspotRatio(items: CheckItem[]): number {
  const checked = items.filter((i) => i.checked && i.result);
  if (checked.length === 0) return HOTSPOT_RATIO_THRESHOLD;
  return Math.max(
    HOTSPOT_RATIO_THRESHOLD,
    ...checked.map((i) => i.result!.hotspotRatio),
  );
}

export function getFailedItems(items: CheckItem[]): CheckItem[] {
  return items.filter((i) => i.checked && !i.result?.overallPass);
}
