import { useState, useRef, useCallback, useEffect } from "react";
import type { Annotation, AnnotationType } from "@/types";

export interface ImageBounds {
  offsetX: number;
  offsetY: number;
  displayWidth: number;
  displayHeight: number;
  scaleX: number;
  scaleY: number;
}

export interface DrawingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UseAnnotationCanvasOptions {
  imageWidth: number;
  imageHeight: number;
  currentTool: AnnotationType | null;
  onAddAnnotation: (annotation: Annotation) => void;
  extraDeps?: unknown[];
}

export interface UseAnnotationCanvasResult {
  containerRef: React.RefObject<HTMLDivElement>;
  imageBounds: ImageBounds | null;
  isDrawing: boolean;
  currentRect: DrawingRect | null;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  handleMouseDown: (e: React.MouseEvent) => void;
  handleMouseMove: (e: React.MouseEvent) => void;
  handleMouseUp: () => void;
  toImageCoords: (
    clientX: number,
    clientY: number,
  ) => { x: number; y: number } | null;
  imageToSvg: (ix: number, iy: number) => { x: number; y: number };
}

export function useAnnotationCanvas({
  imageWidth,
  imageHeight,
  currentTool,
  onAddAnnotation,
  extraDeps = [],
}: UseAnnotationCanvasOptions): UseAnnotationCanvasResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageBounds, setImageBounds] = useState<ImageBounds | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [currentRect, setCurrentRect] = useState<DrawingRect | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calcBounds, ...extraDeps]);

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
      onAddAnnotation({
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
  }, [isDrawing, currentRect, currentTool, onAddAnnotation]);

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

  return {
    containerRef,
    imageBounds,
    isDrawing,
    currentRect,
    hoveredId,
    setHoveredId,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    toImageCoords,
    imageToSvg,
  };
}

export interface RectStyle {
  stroke: string;
  fill: string;
  strokeWidth: number;
  strokeDasharray: string;
}

export function getRectStyle(type: AnnotationType): RectStyle {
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
}

export function getAnnotationLabel(type: AnnotationType): string {
  return type === "closeButton" ? "关闭按钮" : "跳转热区";
}
