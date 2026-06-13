import {
  CheckCircle2,
  XCircle,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import BatchImageUploader from "@/components/BatchImageUploader";

export default function BatchThumbnailList() {
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const setBatchCurrentIndex = useCheckStore((s) => s.setBatchCurrentIndex);
  const removeBatchItem = useCheckStore((s) => s.removeBatchItem);

  if (!batchWorkspace || batchWorkspace.items.length === 0) return null;

  const { items, currentIndex } = batchWorkspace;

  const prevItem = () => {
    if (currentIndex > 0) setBatchCurrentIndex(currentIndex - 1);
  };

  const nextItem = () => {
    if (currentIndex < items.length - 1) setBatchCurrentIndex(currentIndex + 1);
  };

  return (
    <div className="border-b border-zinc-800 bg-zinc-900/50">
      <div className="flex items-center gap-2 px-4 py-2">
        <button
          onClick={prevItem}
          disabled={currentIndex === 0}
          className="p-1.5 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex-1 overflow-x-auto scrollbar-thin">
          <div className="flex gap-2 py-1">
            {items.map((item, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => setBatchCurrentIndex(idx)}
                  className={`
                    relative shrink-0 group cursor-pointer rounded-md overflow-hidden
                    border-2 transition-all
                    ${isActive ? "border-emerald-400" : "border-zinc-700 hover:border-zinc-500"}
                  `}
                >
                  <div className="w-16 h-20 relative">
                    <img
                      src={item.imageDataUrl}
                      alt={item.imageName}
                      className="w-full h-full object-cover"
                    />
                    {item.checked && (
                      <div className="absolute top-1 left-1">
                        {item.result?.overallPass ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 drop-shadow-lg" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-400 drop-shadow-lg" />
                        )}
                      </div>
                    )}
                    {!item.checked && (
                      <div className="absolute top-1 left-1">
                        <Clock className="h-4 w-4 text-zinc-400 drop-shadow-lg" />
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm("确认删除这张图片？")) {
                          removeBatchItem(item.id);
                        }
                      }}
                      className="
                        absolute top-1 right-1
                        p-0.5 rounded bg-zinc-900/80 text-zinc-300 hover:text-red-400 hover:bg-red-900/60
                        transition-colors
                      "
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-zinc-900/80 px-1 py-0.5">
                      <span className="text-[10px] text-zinc-300 font-mono block truncate">
                        {idx + 1}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="shrink-0 flex items-center">
              <BatchImageUploader compact />
            </div>
          </div>
        </div>

        <button
          onClick={nextItem}
          disabled={currentIndex === items.length - 1}
          className="p-1.5 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="ml-2 text-xs text-zinc-500 whitespace-nowrap">
          {currentIndex + 1} / {items.length}
        </div>
      </div>
    </div>
  );
}
