import { useState, useCallback, useRef } from "react";
import { Upload, Image, Plus } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import { compressImageDataUrl } from "@/utils/imageCompression";

const ACCEPTED_TYPES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];

interface ProcessedImage {
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}

interface BatchImageUploaderProps {
  compact?: boolean;
  onReplaceItemId?: string;
}

export default function BatchImageUploader({
  compact,
  onReplaceItemId,
}: BatchImageUploaderProps = {}) {
  const {
    batchWorkspace,
    initBatchWorkspace,
    addBatchImages,
    replaceBatchItem,
    showToast,
  } = useCheckStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files).filter((f) =>
        ACCEPTED_TYPES.includes(f.type),
      );
      if (fileArray.length === 0) {
        showToast("未发现可处理的图片文件", "warning");
        return;
      }

      setProcessing(true);

      if (!onReplaceItemId && !batchWorkspace) {
        initBatchWorkspace();
      }

      const processed: ProcessedImage[] = [];

      for (const file of fileArray) {
        try {
          const rawDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target?.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });

          const { width, height } = await new Promise<{
            width: number;
            height: number;
          }>((resolve, reject) => {
            const img = new window.Image();
            img.onload = () =>
              resolve({ width: img.naturalWidth, height: img.naturalHeight });
            img.onerror = reject;
            img.src = rawDataUrl;
          });

          const dataUrl = await compressImageDataUrl(rawDataUrl, {
            maxDimension: Math.max(width, height) > 1920 ? 1920 : undefined,
            targetSizeKB: 1400,
          });

          processed.push({ file, dataUrl, width, height });
        } catch (e) {
          console.error("处理图片失败:", file.name, e);
          showToast(`处理 ${file.name} 失败`, "error");
        }
      }

      if (processed.length > 0) {
        if (onReplaceItemId && processed[0]) {
          replaceBatchItem(onReplaceItemId, processed[0]);
        } else {
          addBatchImages(processed);
        }
      }

      setProcessing(false);
    },
    [
      batchWorkspace,
      initBatchWorkspace,
      addBatchImages,
      replaceBatchItem,
      onReplaceItemId,
      showToast,
    ],
  );

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (dragCounter.current === 1) setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current = 0;
      setDragging(false);
      const files = e.dataTransfer.files;
      if (files.length > 0) processFiles(files);
    },
    [processFiles],
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) processFiles(files);
      if (inputRef.current) inputRef.current.value = "";
    },
    [processFiles],
  );

  if (compact) {
    const isReplace = !!onReplaceItemId;
    return (
      <>
        <input
          ref={inputRef}
          type="file"
          multiple={!isReplace}
          accept=".png,.jpg,.jpeg,.webp"
          onChange={handleChange}
          className="hidden"
        />
        <button
          onClick={handleClick}
          disabled={processing}
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100 disabled:opacity-50"
        >
          {processing ? (
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
          ) : isReplace ? (
            <Image className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
          )}
          {isReplace ? "换图" : "继续导入"}
        </button>
      </>
    );
  }

  return (
    <div
      onClick={handleClick}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        flex flex-col items-center justify-center w-full h-48 rounded-lg cursor-pointer
        border-2 border-dashed transition-colors
        ${
          dragging
            ? "border-zinc-400 bg-zinc-800/50"
            : "border-zinc-700 bg-zinc-900 hover:border-zinc-500 hover:bg-zinc-800/30"
        }
        ${processing ? "opacity-60 pointer-events-none" : ""}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.webp"
        onChange={handleChange}
        className="hidden"
      />
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        {processing ? (
          <>
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-zinc-500 border-t-transparent" />
            <p className="text-sm font-medium text-zinc-400">正在处理图片...</p>
          </>
        ) : dragging ? (
          <>
            <Upload size={40} className="text-zinc-400" />
            <p className="text-sm font-medium text-zinc-400">释放以上传图片</p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Plus size={20} className="text-emerald-400" />
              <Image size={40} />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-400">批量导入截图</p>
              <p className="text-xs text-zinc-600 mt-1">
                可一次选择多张，或拖拽整个文件夹
              </p>
            </div>
            <p className="text-xs text-zinc-600">支持 PNG、JPG、WEBP 格式</p>
          </>
        )}
      </div>
    </div>
  );
}
