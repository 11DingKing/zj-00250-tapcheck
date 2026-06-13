export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  targetSizeKB?: number;
}

export async function compressImageDataUrl(
  dataUrl: string,
  options: CompressionOptions = {},
): Promise<string> {
  const {
    maxDimension = 1920,
    quality = 0.82,
    targetSizeKB = 1800,
  } = options;

  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const { naturalWidth, naturalHeight } = img;
      const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(naturalWidth * scale);
      canvas.height = Math.round(naturalHeight * scale);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let currentQuality = quality;
      let result = canvas.toDataURL("image/jpeg", currentQuality);

      const targetBytes = targetSizeKB * 1024;
      let attempts = 0;
      const maxAttempts = 5;

      while (
        result.length * 0.75 > targetBytes &&
        currentQuality > 0.35 &&
        attempts < maxAttempts
      ) {
        currentQuality = Math.max(0.35, currentQuality - 0.12);
        result = canvas.toDataURL("image/jpeg", currentQuality);
        attempts += 1;
      }

      if (result.length * 0.75 > targetBytes) {
        const finalScale = Math.sqrt(targetBytes / (result.length * 0.75));
        const finalCanvas = document.createElement("canvas");
        finalCanvas.width = Math.max(320, Math.round(canvas.width * finalScale));
        finalCanvas.height = Math.max(320, Math.round(canvas.height * finalScale));
        const finalCtx = finalCanvas.getContext("2d");
        if (finalCtx) {
          finalCtx.drawImage(canvas, 0, 0, finalCanvas.width, finalCanvas.height);
          result = finalCanvas.toDataURL("image/jpeg", 0.78);
        }
      }

      resolve(result);
    };
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = dataUrl;
  });
}

export function estimateDataUrlSizeKB(dataUrl: string): number {
  const base64Length = dataUrl.split(",")[1]?.length ?? 0;
  return Math.round((base64Length * 0.75) / 1024);
}
