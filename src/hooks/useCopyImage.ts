import { useCallback } from 'react';
import { imageFullUrl } from '../api';
import toast from 'react-hot-toast';

export function useCopyImage() {
  const copyImage = useCallback(async (imageId: string) => {
    try {
      const response = await fetch(imageFullUrl(imageId));
      const blob = await response.blob();
      // Convert to PNG for clipboard compatibility
      const pngBlob = blob.type === 'image/png' ? blob : await convertToPng(blob);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob }),
      ]);
      toast.success('Image copied to clipboard', { style: { background: '#1f2937', color: '#f3f4f6' } });
    } catch {
      toast.error('Failed to copy image. Try downloading instead.', { style: { background: '#1f2937', color: '#f3f4f6' } });
    }
  }, []);

  return { copyImage };
}

function convertToPng(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('No canvas context'));
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to convert'));
      }, 'image/png');
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}
