import { Link } from "react-router-dom";
import {
  Shield,
  Spline,
  MousePointerClick,
  Layers,
  Trash2,
  FileText,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import ImageUploader from "@/components/ImageUploader";
import AnnotationCanvas from "@/components/AnnotationCanvas";
import RatioPanel from "@/components/RatioPanel";
import BehaviorForm from "@/components/BehaviorForm";
import ComplianceResultPanel from "@/components/ComplianceResultPanel";

export default function Home() {
  const workspace = useCheckStore((s) => s.workspace);
  const setCurrentTool = useCheckStore((s) => s.setCurrentTool);
  const clearImage = useCheckStore((s) => s.clearImage);
  const hasImage = !!workspace.imageDataUrl;

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-emerald-400" />
          <h1 className="text-lg font-semibold tracking-tight">开屏合规自查</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/batch"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <Layers className="h-4 w-4" />
            批量自查
          </Link>
          <Link
            to="/history"
            className="rounded-md px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            历史记录
          </Link>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col border-r border-zinc-800">
          {!hasImage ? (
            <div className="flex-1 p-6">
              <ImageUploader />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
                <FileText className="h-4 w-4 shrink-0 text-zinc-500" />
                <span
                  className="text-sm text-zinc-300 truncate flex-1"
                  title={workspace.imageName}
                >
                  {workspace.imageName}
                </span>
                <span className="text-xs text-zinc-500 shrink-0">
                  {workspace.imageWidth}×{workspace.imageHeight}
                </span>
                <span className="text-xs text-zinc-600 shrink-0">
                  {workspace.annotations.length} 个标注
                </span>
                <ImageUploader compact />
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "确认删除当前图片？所有未保存的标注将被清空。",
                      )
                    ) {
                      clearImage();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-red-600/20 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  删除
                </button>
              </div>

              <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-2">
                <span className="text-xs text-zinc-500 mr-2">标注工具</span>
                <button
                  onClick={() =>
                    setCurrentTool(
                      workspace.currentTool === "closeButton"
                        ? null
                        : "closeButton",
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    workspace.currentTool === "closeButton"
                      ? "bg-red-500/20 text-red-400 ring-1 ring-red-500/40"
                      : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300"
                  }`}
                >
                  <Spline className="h-3.5 w-3.5" />
                  关闭按钮
                </button>
                <button
                  onClick={() =>
                    setCurrentTool(
                      workspace.currentTool === "hotspot" ? null : "hotspot",
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    workspace.currentTool === "hotspot"
                      ? "bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/40"
                      : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300"
                  }`}
                >
                  <MousePointerClick className="h-3.5 w-3.5" />
                  跳转热区
                </button>
                {workspace.currentTool && (
                  <span className="ml-auto text-xs text-zinc-600">
                    在截图上拖拽绘制矩形框
                  </span>
                )}
                {!workspace.currentTool && (
                  <span className="ml-auto text-xs text-zinc-600">
                    选择工具后在截图上拖拽标注
                  </span>
                )}
              </div>
              <div className="flex-1 p-4">
                <AnnotationCanvas />
              </div>
            </>
          )}
        </div>

        <div className="flex w-80 flex-col overflow-y-auto lg:w-96">
          <div className="border-b border-zinc-800 p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              面积占比
            </h2>
            <RatioPanel />
          </div>

          <div className="border-b border-zinc-800 p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              行为特征
            </h2>
            <BehaviorForm />
          </div>

          <div className="flex-1 p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              合规判定
            </h2>
            <ComplianceResultPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
