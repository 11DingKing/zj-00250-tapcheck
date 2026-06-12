import { useState, useRef, useCallback, useEffect } from "react";
import { Trash2 } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";

interface ImageBounds {
  offsetX: number;
  offsetY: number;
  displayWidth: number;
  displayHeight: number;
  scaleX: number;
  scaleY: number;
}

export default function BatchAnnotationCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageBounds, setImageBounds] = useState<ImageBounds | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [currentRect, setCurrentRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const addBatchAnnotation = useCheckStore((s) => s.addBatchAnnotation);
  const removeBatchAnnotation = useCheckStore((s) => s.removeBatchAnnotation);

  const currentItem = batchWorkspace?.items[batchWorkspace.currentIndex];
  const currentTool = batchWorkspace?.currentTool ?? null;

  const {
    imageDataUrl = "",
    imageWidth = 0,
    imageHeight = 0,
    annotations = [],
  } = currentItem || {};

  const calcBounds = useCallback(() => {
    const container = containerRef.current;
    if (!container || !imageWidth || !imageHeight) {
      setImageBounds(null);
      return;
    }
    const rect = container.getBoundingClientRect();
    const containerW = rect.width;
    const containerH = rect.height;
    const scale = Math.min(containerW / imageWidth, containerH / imageHeight);
    const displayWidth = imageWidth * scale;
    const displayHeight = imageHeight * scale;
    const offsetX = (containerW - displayWidth) / 2;
    const offsetY = (containerH - displayHeight) / 2;
    setImageBounds({
      offsetX,
      offsetY,
      displayWidth,
      displayHeight,
      scaleX: scale,
      scaleY: scale,
    });
  }, [imageWidth, imageHeight]);

  useEffect(() => {
    calcBounds();
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(calcBounds);
    observer.observe(container);
    return () => observer.disconnect();
  }, [calcBounds, batchWorkspace?.currentIndex]);

  const toImageCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!imageBounds || !containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const mx = clientX - rect.left - imageBounds.offsetX;
      const my = clientY - rect.top - imageBounds.offsetY;
      return {
        x: mx / imageBounds.scaleX,
        y: my / imageBounds.scaleY,
      };
    },
    [imageBounds],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!currentTool || !imageBounds) return;
      const img = toImageCoords(e.clientX, e.clientY);
      if (!img) return;
      setIsDrawing(true);
      setStartX(img.x);
      setStartY(img.y);
      setCurrentRect({ x: img.x, y: img.y, width: 0, height: 0 });
    },
    [currentTool, imageBounds, toImageCoords],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDrawing || !currentTool || !imageBounds) return;
      const img = toImageCoords(e.clientX, e.clientY);
      if (!img) return;
      const x = Math.min(startX, img.x);
      const y = Math.min(startY, img.y);
      const width = Math.abs(img.x - startX);
      const height = Math.abs(img.y - startY);
      setCurrentRect({ x, y, width, height });
    },
    [isDrawing, currentTool, imageBounds, toImageCoords, startX, startY],
  );

  const handleMouseUp = useCallback(() => {
    if (!isDrawing || !currentRect || !currentTool) {
      setIsDrawing(false);
      setCurrentRect(null);
      return;
    }
    if (currentRect.width > 2 && currentRect.height > 2) {
      addBatchAnnotation({
        id: crypto.randomUUID(),
        type: currentTool,
        x: currentRect.x,
        y: currentRect.y,
        width: currentRect.width,
        height: currentRect.height,
      });
    }
    setIsDrawing(false);
    setCurrentRect(null);
  }, [isDrawing, currentRect, currentTool, addBatchAnnotation]);

  const getRectStyle = (type: "closeButton" | "hotspot") => {
    if (type === "closeButton") {
      return {
        stroke: "#EF4444",
        fill: "rgba(239,68,68,0.15)",
        strokeWidth: 2,
        strokeDasharray: "6 3",
      };
    }
    return {
      stroke: "#3B82F6",
      fill: "rgba(59,130,246,0.15)",
      strokeWidth: 2,
      strokeDasharray: "none",
    };
  };

  const imageToSvg = useCallback(
    (ix: number, iy: number) => {
      if (!imageBounds) return { x: 0, y: 0 };
      return {
        x: ix * imageBounds.scaleX,
        y: iy * imageBounds.scaleY,
      };
    },
    [imageBounds],
  );

  const renderAnnotation = (ann: (typeof annotations)[0]) => {
    const topLeft = imageToSvg(ann.x, ann.y);
    const style = getRectStyle(ann.type);
    const svgW = ann.width * (imageBounds?.scaleX ?? 1);
    const svgH = ann.height * (imageBounds?.scaleY ?? 1);
    const isHovered = hoveredId === ann.id;
    const label = ann.type === "closeButton" ? "关闭按钮" : "跳转热区";
    const dimLabel = `${Math.round(ann.width)}×${Math.round(ann.height)}`;

    return (
      <g
        key={ann.id}
        onMouseEnter={() => setHoveredId(ann.id)}
        onMouseLeave={() => setHoveredId(null)}
      >
        <rect
          x={topLeft.x}
          y={topLeft.y}
          width={svgW}
          height={svgH}
          stroke={style.stroke}
          fill={style.fill}
          strokeWidth={style.strokeWidth}
          strokeDasharray={style.strokeDasharray}
        />
        <text
          x={topLeft.x + 4}
          y={topLeft.y - 6}
          fill={style.stroke}
          fontSize={12}
          fontFamily="sans-serif"
          fontWeight={600}
        >
          {label} {dimLabel}
        </text>
        {isHovered && (
          <g
            onClick={() => removeBatchAnnotation(ann.id)}
            style={{ cursor: "pointer" }}
          >
            <rect
              x={topLeft.x + svgW - 20}
              y={topLeft.y - 2}
              width={20}
              height={20}
              rx={4}
              fill="rgba(0,0,0,0.7)"
            />
            <Trash2
              x={topLeft.x + svgW - 18}
              y={topLeft.y + 1}
              width={16}
              height={16}
              color="#fff"
            />
          </g>
        )}
      </g>
    );
  };

  const renderCurrentRect = () => {
    if (!currentRect || !imageBounds || !currentTool) return null;
    const topLeft = imageToSvg(currentRect.x, currentRect.y);
    const style = getRectStyle(currentTool);
    const svgW = currentRect.width * imageBounds.scaleX;
    const svgH = currentRect.height * imageBounds.scaleY;
    return (
      <rect
        x={topLeft.x}
        y={topLeft.y}
        width={svgW}
        height={svgH}
        stroke={style.stroke}
        fill={style.fill}
        strokeWidth={style.strokeWidth}
        strokeDasharray={style.strokeDasharray}
        pointerEvents="none"
      />
    );
  };

  if (!imageDataUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-500">
        <p>请先上传截图</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900"
      style={{ cursor: currentTool ? "crosshair" : "default" }}
    >
      <img
        src={imageDataUrl}
        alt="screenshot"
        className="absolute inset-0 h-full w-full object-contain pointer-events-none select-none"
        draggable={false}
      />
      {imageBounds && (
        <svg
          className="absolute top-0 left-0"
          style={{
            width: imageBounds.displayWidth,
            height: imageBounds.displayHeight,
            marginLeft: imageBounds.offsetX,
            marginTop: imageBounds.offsetY,
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {annotations.map(renderAnnotation)}
          {renderCurrentRect()}
        </svg>
      )}
    </div>
  );
}
