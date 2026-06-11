import { useState, useCallback, useRef } from "react";
import { Upload, Image, X } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";

const ACCEPTED_TYPES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];

export default function ImageUploader() {
  const { setImage, clearImage, workspace } = useCheckStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);
  const [dragging, setDragging] = useState(false);

  const processFile = useCallback(
    (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const img = new window.Image();
        img.onload = () => {
          setImage(file, dataUrl, img.naturalWidth, img.naturalHeight);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [setImage],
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

  if (workspace.imageDataUrl) {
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
        {dragging ? (
          <Upload size={40} className="text-zinc-400" />
        ) : (
          <Image size={40} />
        )}
        <div className="text-center">
          <p className="text-sm font-medium text-zinc-400">
            {dragging ? "释放以上传图片" : "拖拽图片到此处"}
          </p>
          {!dragging && (
            <p className="text-xs text-zinc-600 mt-1">或点击选择文件</p>
          )}
        </div>
        <p className="text-xs text-zinc-600">支持 PNG、JPG、WEBP 格式</p>
      </div>
    </div>
  );
}
