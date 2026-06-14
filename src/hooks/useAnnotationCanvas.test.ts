import { describe, it, expect } from "vitest";
import { getRectStyle, getAnnotationLabel } from "@/hooks/useAnnotationCanvas";
import type { AnnotationType } from "@/types";

describe("useAnnotationCanvas - 辅助函数", () => {
  it("getRectStyle closeButton 使用红色虚线", () => {
    const style = getRectStyle("closeButton");
    expect(style.stroke).toBe("#EF4444");
    expect(style.strokeDasharray).toBe("6 3");
    expect(style.fill).toMatch(/^rgba\(239,68,68/);
    expect(style.strokeWidth).toBe(2);
  });

  it("getRectStyle hotspot 使用蓝色实线", () => {
    const style = getRectStyle("hotspot");
    expect(style.stroke).toBe("#3B82F6");
    expect(style.strokeDasharray).toBe("none");
    expect(style.fill).toMatch(/^rgba\(59,130,246/);
  });

  it("getAnnotationLabel 返回中文标签", () => {
    const cases: Array<[AnnotationType, string]> = [
      ["closeButton", "关闭按钮"],
      ["hotspot", "跳转热区"],
    ];
    cases.forEach(([type, label]) => {
      expect(getAnnotationLabel(type)).toBe(label);
    });
  });

  it("getRectStyle 返回稳定结构", () => {
    (["closeButton", "hotspot"] as AnnotationType[]).forEach((t) => {
      const s = getRectStyle(t);
      expect(Object.keys(s).sort()).toEqual([
        "fill",
        "stroke",
        "strokeDasharray",
        "strokeWidth",
      ]);
      expect(typeof s.fill).toBe("string");
      expect(typeof s.stroke).toBe("string");
      expect(typeof s.strokeWidth).toBe("number");
      expect(typeof s.strokeDasharray).toBe("string");
    });
  });
});
