export type AnnotationType = "closeButton" | "hotspot";

export interface Annotation {
  id: string;
  type: AnnotationType;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BehaviorCheck {
  autoCountdown: boolean;
  shakeJump: boolean;
  countdownOver3s: boolean;
  closeButtonClear: boolean;
}

export interface ComplianceResult {
  r1_closeBtnAreaRatio: boolean;
  r2_closeBtnPosition: boolean;
  r3_hotspotAreaRatio: boolean;
  r4_noAutoCountdown: boolean;
  r5_noShakeJump: boolean;
  r6_countdownDuration: boolean;
  r7_closeBtnClear: boolean;
  overallPass: boolean;
  closeBtnRatio: number;
  hotspotRatio: number;
}

export interface CheckRecord {
  id: string;
  imageName: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  behavior: BehaviorCheck;
  result: ComplianceResult;
  createdAt: number;
}

export interface CheckItem {
  id: string;
  imageName: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  behavior: BehaviorCheck;
  result: ComplianceResult | null;
  checked: boolean;
}

export interface BatchCheckRecord {
  id: string;
  name: string;
  items: CheckItem[];
  createdAt: number;
  updatedAt: number;
}

export interface BatchWorkspaceState {
  id: string;
  name: string;
  items: CheckItem[];
  currentIndex: number;
  currentTool: "closeButton" | "hotspot" | null;
}

export interface BatchSummary {
  totalItems: number;
  checkedCount: number;
  passCount: number;
  failCount: number;
  pendingCount: number;
  overallPassRate: number;
  topIssues: Array<{ ruleId: string; label: string; count: number }>;
}

export interface ComplianceRule {
  id: string;
  label: string;
  description: string;
  key: keyof ComplianceResult;
}
