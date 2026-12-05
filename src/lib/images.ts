/** 封面 / 截图上传校验：只认常见图片格式（按文件头判断，不信扩展名），每张不超过 1 MB */
export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_SCREENSHOTS = 6;

export class ImageError extends Error {}

export function sniffImage(bytes: Uint8Array): { mime: string; width?: number; height?: number } | null {
  const b = bytes;
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { mime: "image/png", width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ...jpegSize(b) };
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { mime: "image/webp" };
  if (b.length > 6 && String.fromCharCode(...b.slice(0, 4)) === "GIF8") {
    return { mime: "image/gif", width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
  }
  return null;
}

function jpegSize(b: Uint8Array): { width?: number; height?: number } {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return {};
    const marker = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker >= 0xc0 && marker <= 0xc3) return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
    i += 2 + len;
  }
  return {};
}

export async function readImageFile(file: File, label: string) {
  if (file.size > MAX_IMAGE_BYTES) throw new ImageError(`${label}超过 1 MB，请压缩后再传`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = sniffImage(bytes);
  if (!info) throw new ImageError(`${label}不是 PNG / JPG / WebP / GIF 图片`);
  return { ...info, data: Buffer.from(bytes) };
}

export const imageUrl = (id: string) => `/api/images/${id}`;
