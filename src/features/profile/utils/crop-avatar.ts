export const AVATAR_PX = 256;

/** Largest centred square of a width x height image. */
export function centreSquare(width: number, height: number) {
  const side = Math.min(width, height);
  return { side, x: (width - side) / 2, y: (height - side) / 2 };
}

/** Centre-crops an image file to a 256px JPEG. Canvas + toBlob only, so it runs on Safari 15 (iPhone 7). */
export async function cropAvatar(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const { side, x, y } = centreSquare(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_PX;
    canvas.height = AVATAR_PX;
    const context = canvas.getContext("2d");
    if (!context || !side) throw new Error("Không đọc được ảnh này.");
    context.fillStyle = "white"; // transparent PNG areas become white, as the server does
    context.fillRect(0, 0, AVATAR_PX, AVATAR_PX);
    context.drawImage(image, x, y, side, side, 0, 0, AVATAR_PX, AVATAR_PX);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Không xử lý được ảnh này."))), "image/jpeg", 0.9);
    });
  } finally {
    URL.revokeObjectURL(src);
  }
}
