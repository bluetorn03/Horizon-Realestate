/**
 * Client-side Canvas WebP optimizer: shrinks oversized smartphone photos and
 * PNG screenshots before uploading so Hostinger uploads stay lightweight & fast.
 * Server PHP GD also re-verifies and finalizes WebP conversion cleanly.
 */
export async function compressImageToWebp(
  file: File,
  maxDimension = 1920,
  quality = 0.85
): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // Already a small WebP under 450 KB -> upload as-is
  if (file.type === 'image/webp' && file.size <= 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width <= 0 || height <= 0) {
          resolve(file);
          return;
        }

        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size * 1.15) {
              resolve(file);
              return;
            }
            const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
            resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
          },
          'image/webp',
          quality
        );
      } catch {
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
