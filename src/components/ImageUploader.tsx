import { useState, useCallback, useRef } from "react";
import { Upload, Image, X } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import { compressImageDataUrl } from "@/utils/imageCompression";

const ACCEPTED_TYPES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];

interface ImageUploaderProps {
  compact?: boolean;
  onFileProcessed?: (
    file: File,
    dataUrl: string,
    width: number,
    height: number,
  ) => void;
}

export default function ImageUploader({
  compact,
  onFileProcessed,
}: ImageUploaderProps = {}) {
  const { setImage, clearImage, workspace, showToast } = useCheckStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        showToast("不支持的图片格式", "warning");
        return;
      }
      setProcessing(true);
      try {
        const rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const { naturalWidth, naturalHeight } = await new Promise<{
          naturalWidth: number;
          naturalHeight: number;
        }>((resolve, reject) => {
          const img = new window.Image();
          img.onload = () =>
            resolve({
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
            });
          img.onerror = reject;
          img.src = rawDataUrl;
        });

        const dataUrl = await compressImageDataUrl(rawDataUrl, {
          maxDimension:
            Math.max(naturalWidth, naturalHeight) > 1920 ? 1920 : undefined,
          targetSizeKB: 1600,
        });

        if (onFileProcessed) {
          onFileProcessed(file, dataUrl, naturalWidth, naturalHeight);
        } else {
          setImage(file, dataUrl, naturalWidth, naturalHeight);
        }
      } catch (e) {
        console.error("处理图片失败:", e);
        showToast("图片处理失败，请换一张试试", "error");
      } finally {
        setProcessing(false);
      }
    },
    [setImage, onFileProcessed, showToast],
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
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      if (inputRef.current) inputRef.current.value = "";
    },
    [processFile],
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      clearImage();
    },
    [clearImage],
  );

  if (compact) {
    return (
      <>
        <input
          ref={inputRef}
          type="file"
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
          ) : (
            <Image className="h-3.5 w-3.5 text-emerald-400" />
          )}
          换图
        </button>
      </>
    );
  }

  if (workspace.imageDataUrl && !compact) {
    return (
      <div className="relative w-full h-full rounded-lg overflow-hidden border border-zinc-700 bg-zinc-900">
        <img
          src={workspace.imageDataUrl}
          alt={workspace.imageName}
          className="w-full h-full object-contain"
        />
        <button
          onClick={handleClear}
          className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>
        <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-gradient-to-t from-zinc-900/90 to-transparent">
          <p className="text-xs text-zinc-400 truncate">
            {workspace.imageName}
          </p>
        </div>
      </div>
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
        flex flex-col items-center justify-center w-full h-full rounded-lg cursor-pointer
        border-2 border-dashed transition-colors
        ${dragging ? "border-zinc-400 bg-zinc-800/50" : "border-zinc-700 bg-zinc-900 hover:border-zinc-500 hover:bg-zinc-800/30"}
        ${processing ? "opacity-60 pointer-events-none" : ""}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp"
        onChange={handleChange}
        className="hidden"
      />
      <div className="flex flex-col items-center gap-3 text-zinc-500">
        {processing ? (
          <>
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-zinc-500 border-t-transparent" />
            <p className="text-sm font-medium text-zinc-400">正在处理图片…</p>
          </>
        ) : dragging ? (
          <>
            <Upload size={40} className="text-zinc-400" />
            <p className="text-sm font-medium text-zinc-400">释放以上传图片</p>
          </>
        ) : (
          <>
            <Image size={40} />
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-400">
                拖拽截图到此处
              </p>
              <p className="text-xs text-zinc-600 mt-1">或点击选择文件</p>
            </div>
            <p className="text-xs text-zinc-600">支持 PNG、JPG、WEBP 格式</p>
          </>
        )}
      </div>
    </div>
  );
}
