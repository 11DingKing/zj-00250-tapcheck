import type { Annotation, BehaviorCheck, ComplianceResult } from "@/types";

export function calcCloseBtnRatio(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): number {
  if (imageWidth === 0 || imageHeight === 0) return 0;
  const totalArea = imageWidth * imageHeight;
  const closeBtnArea = annotations
    .filter((a) => a.type === "closeButton")
    .reduce((sum, a) => sum + Math.abs(a.width * a.height), 0);
  return closeBtnArea / totalArea;
}

export function calcHotspotRatio(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): number {
  if (imageWidth === 0 || imageHeight === 0) return 0;
  const totalArea = imageWidth * imageHeight;
  const hotspotArea = annotations
    .filter((a) => a.type === "hotspot")
    .reduce((sum, a) => sum + Math.abs(a.width * a.height), 0);
  return hotspotArea / totalArea;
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

export function runComplianceCheck(
  annotations: Annotation[],
  behavior: BehaviorCheck,
  imageWidth: number,
  imageHeight: number,
): ComplianceResult {
  const closeBtnRatio = calcCloseBtnRatio(annotations, imageWidth, imageHeight);
  const hotspotRatio = calcHotspotRatio(annotations, imageWidth, imageHeight);
  const inCorner = isCloseBtnInCorner(annotations, imageWidth, imageHeight);

  const r1 = closeBtnRatio >= 0.003;
  const r2 = inCorner;
  const r3 = hotspotRatio <= 0.5;
  const r4 = !behavior.autoCountdown;
  const r5 = !behavior.shakeJump;
  const r6 = !behavior.autoCountdown || behavior.countdownOver3s;
  const r7 = behavior.closeButtonClear;
  const overallPass = r1 && r2 && r3 && r4 && r5 && r6 && r7;

  return {
    r1_closeBtnAreaRatio: r1,
    r2_closeBtnPosition: r2,
    r3_hotspotAreaRatio: r3,
    r4_noAutoCountdown: r4,
    r5_noShakeJump: r5,
    r6_countdownDuration: r6,
    r7_closeBtnClear: r7,
    overallPass,
    closeBtnRatio,
    hotspotRatio,
  };
}

export const COMPLIANCE_RULES = [
  {
    id: "R1",
    label: "关闭按钮面积占屏比不低于 0.3%",
    description: "关闭按钮框选面积 / 整图面积 ≥ 0.3%",
    key: "r1_closeBtnAreaRatio" as const,
  },
  {
    id: "R2",
    label: "关闭按钮位于屏幕四角区域",
    description: "关闭按钮框中心点距最近屏幕角距离 < 屏幕短边 25%",
    key: "r2_closeBtnPosition" as const,
  },
  {
    id: "R3",
    label: "跳转热区面积占屏比不超过 50%",
    description: "跳转热区框选面积 / 整图面积 ≤ 50%",
    key: "r3_hotspotAreaRatio" as const,
  },
  {
    id: "R4",
    label: "不存在自动倒计时跳转",
    description: "开屏页不应设置自动倒计时跳转行为",
    key: "r4_noAutoCountdown" as const,
  },
  {
    id: "R5",
    label: "不存在摇一摇跳转",
    description: "开屏页不应设置摇一摇跳转行为",
    key: "r5_noShakeJump" as const,
  },
  {
    id: "R6",
    label: "如存在倒计时，时长不低于3秒",
    description: "若存在倒计时跳转，倒计时时长应 ≥ 3秒",
    key: "r6_countdownDuration" as const,
  },
  {
    id: "R7",
    label: "关闭按钮清晰可辨",
    description: "关闭按钮应清晰可见，用户易于识别和点击",
    key: "r7_closeBtnClear" as const,
  },
];
