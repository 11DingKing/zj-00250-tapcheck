import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Spline,
  MousePointerClick,
  Layers,
  ArrowLeft,
  Save,
  Trash2,
  FileText,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import BatchImageUploader from "@/components/BatchImageUploader";
import BatchThumbnailList from "@/components/BatchThumbnailList";
import BatchAnnotationCanvas from "@/components/BatchAnnotationCanvas";
import BatchRatioPanel from "@/components/BatchRatioPanel";
import BatchBehaviorForm from "@/components/BatchBehaviorForm";
import BatchResultPanel from "@/components/BatchResultPanel";
import BatchSummaryPanel from "@/components/BatchSummaryPanel";
import BatchExportPanel from "@/components/BatchExportPanel";

type TabKey = "annotate" | "summary";

export default function BatchPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("annotate");
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const setBatchCurrentTool = useCheckStore((s) => s.setBatchCurrentTool);
  const saveBatchRecord = useCheckStore((s) => s.saveBatchRecord);
  const clearBatchWorkspace = useCheckStore((s) => s.clearBatchWorkspace);
  const removeBatchItem = useCheckStore((s) => s.removeBatchItem);

  const hasItems = (batchWorkspace?.items.length ?? 0) > 0;
  const currentTool = batchWorkspace?.currentTool ?? null;
  const currentItem = batchWorkspace?.items[batchWorkspace.currentIndex];
  const allChecked =
    batchWorkspace?.items.length > 0 &&
    batchWorkspace.items.every((i) => i.checked);
  const hasAnyChecked = batchWorkspace?.items.some((i) => i.checked) ?? false;

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Layers className="h-6 w-6 text-emerald-400" />
          <h1 className="text-lg font-semibold tracking-tight">批量合规自查</h1>
          {batchWorkspace && (
            <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-400">
              {batchWorkspace.items.length} 张
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasAnyChecked && (
            <button
              onClick={saveBatchRecord}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-600/30"
            >
              <Save className="h-3.5 w-3.5" />
              保存记录
            </button>
          )}
          {hasItems && (
            <button
              onClick={() => {
                if (window.confirm("确认清空当前批量工作区？")) {
                  clearBatchWorkspace();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600/15 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-600/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空
            </button>
          )}
          <Link
            to="/history"
            className="rounded-md px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            历史记录
          </Link>
        </div>
      </header>

      {!hasItems ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-lg">
            <BatchImageUploader />
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1 border-b border-zinc-800 px-4 pt-2">
            <button
              onClick={() => setActiveTab("annotate")}
              className={`rounded-t-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "annotate"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              逐张标注
            </button>
            <button
              onClick={() => setActiveTab("summary")}
              className={`rounded-t-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "summary"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              汇总对比
            </button>
            {allChecked && (
              <div className="ml-auto flex items-center gap-2 pr-2">
                <BatchExportPanel />
              </div>
            )}
          </div>

          {activeTab === "annotate" ? (
            <>
              <BatchThumbnailList />

              <div className="flex flex-1 overflow-hidden">
                <div className="flex flex-1 flex-col border-r border-zinc-800">
                  {currentItem && (
                    <div className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
                      <FileText className="h-4 w-4 shrink-0 text-zinc-500" />
                      <span
                        className="text-sm text-zinc-300 truncate flex-1"
                        title={currentItem.imageName}
                      >
                        {currentItem.imageName}
                      </span>
                      <span className="text-xs text-zinc-500 shrink-0">
                        {currentItem.imageWidth}×{currentItem.imageHeight}
                      </span>
                      <span className="text-xs text-zinc-600 shrink-0">
                        {currentItem.annotations.length} 个标注
                      </span>
                      <BatchImageUploader
                        compact
                        onReplaceItemId={currentItem.id}
                      />
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              "确认删除当前图片？该图片的所有标注将被清除。",
                            )
                          ) {
                            removeBatchItem(currentItem.id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-red-600/20 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        删除
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-2">
                    <span className="text-xs text-zinc-500 mr-2">标注工具</span>
                    <button
                      onClick={() =>
                        setBatchCurrentTool(
                          currentTool === "closeButton" ? null : "closeButton",
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        currentTool === "closeButton"
                          ? "bg-red-500/20 text-red-400 ring-1 ring-red-500/40"
                          : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300"
                      }`}
                    >
                      <Spline className="h-3.5 w-3.5" />
                      关闭按钮
                    </button>
                    <button
                      onClick={() =>
                        setBatchCurrentTool(
                          currentTool === "hotspot" ? null : "hotspot",
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        currentTool === "hotspot"
                          ? "bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/40"
                          : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300"
                      }`}
                    >
                      <MousePointerClick className="h-3.5 w-3.5" />
                      跳转热区
                    </button>
                    {currentTool && (
                      <span className="ml-auto text-xs text-zinc-600">
                        在截图上拖拽绘制矩形框
                      </span>
                    )}
                    {!currentTool && hasItems && (
                      <span className="ml-auto text-xs text-zinc-600">
                        选择工具后在截图上拖拽标注
                      </span>
                    )}
                  </div>
                  <div className="flex-1 p-4">
                    <BatchAnnotationCanvas />
                  </div>
                </div>

                <div className="flex w-80 flex-col overflow-y-auto lg:w-96">
                  <div className="border-b border-zinc-800 p-4">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      面积占比
                    </h2>
                    <BatchRatioPanel />
                  </div>

                  <div className="border-b border-zinc-800 p-4">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      行为特征
                    </h2>
                    <BatchBehaviorForm />
                  </div>

                  <div className="flex-1 p-4">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      合规判定
                    </h2>
                    <BatchResultPanel />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-6">
              <BatchSummaryPanel />
            </div>
          )}
        </>
      )}
    </div>
  );
}
