import { CheckCircle2, AlertCircle } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import {
  calcCloseBtnRatio,
  calcHotspotRatio,
  CLOSE_BTN_RATIO_THRESHOLD,
  HOTSPOT_RATIO_THRESHOLD,
} from "@/utils/compliance";

export default function BatchRatioPanel() {
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const currentItem = batchWorkspace?.items[batchWorkspace.currentIndex];

  if (!currentItem) {
    return (
      <div className="flex flex-col gap-4 rounded-lg bg-zinc-800 p-4">
        <p className="text-sm text-zinc-500 text-center">请先导入截图</p>
      </div>
    );
  }

  const { annotations, imageWidth, imageHeight } = currentItem;

  const closeBtnRatio = calcCloseBtnRatio(annotations, imageWidth, imageHeight);
  const hotspotRatio = calcHotspotRatio(annotations, imageWidth, imageHeight);

  const closeBtnCompliant = closeBtnRatio >= CLOSE_BTN_RATIO_THRESHOLD;
  const hotspotCompliant = hotspotRatio <= HOTSPOT_RATIO_THRESHOLD;

  return (
    <div className="flex flex-col gap-4 rounded-lg bg-zinc-800 p-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-zinc-400">关闭按钮面积占比</span>
          {closeBtnCompliant ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-400" />
          )}
        </div>
        <span className="font-mono text-2xl text-zinc-100">
          {(closeBtnRatio * 100).toFixed(2)}%
        </span>
        <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-700">
          <div
            className={`h-full rounded-full ${closeBtnCompliant ? "bg-emerald-400" : "bg-red-400"}`}
            style={{
              width: `${Math.min(((closeBtnRatio * 100) / (CLOSE_BTN_RATIO_THRESHOLD * 100)) * 100, 100)}%`,
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-zinc-400">跳转热区面积占比</span>
          {hotspotCompliant ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-400" />
          )}
        </div>
        <span className="font-mono text-2xl text-zinc-100">
          {(hotspotRatio * 100).toFixed(2)}%
        </span>
        <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-700">
          <div
            className={`h-full rounded-full ${hotspotCompliant ? "bg-emerald-400" : "bg-red-400"}`}
            style={{
              width: `${Math.min(((hotspotRatio * 100) / (HOTSPOT_RATIO_THRESHOLD * 100)) * 100, 100)}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
