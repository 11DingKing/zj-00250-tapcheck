import { useCallback } from "react";
import { Trash2 } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import {
  useAnnotationCanvas,
  getRectStyle,
  getAnnotationLabel,
} from "@/hooks/useAnnotationCanvas";

export default function BatchAnnotationCanvas() {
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

  const {
    containerRef,
    imageBounds,
    currentRect,
    hoveredId,
    setHoveredId,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    imageToSvg,
  } = useAnnotationCanvas({
    imageWidth,
    imageHeight,
    currentTool,
    onAddAnnotation: addBatchAnnotation,
    extraDeps: [batchWorkspace?.currentIndex],
  });

  const renderAnnotation = useCallback(
    (ann: (typeof annotations)[0]) => {
      const topLeft = imageToSvg(ann.x, ann.y);
      const style = getRectStyle(ann.type);
      const svgW = ann.width * (imageBounds?.scaleX ?? 1);
      const svgH = ann.height * (imageBounds?.scaleY ?? 1);
      const isHovered = hoveredId === ann.id;
      const label = getAnnotationLabel(ann.type);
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
    },
    [imageBounds, imageToSvg, hoveredId, setHoveredId, removeBatchAnnotation],
  );

  const renderCurrentRect = useCallback(() => {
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
  }, [currentRect, imageBounds, currentTool, imageToSvg]);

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
