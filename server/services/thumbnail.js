import sharp from 'sharp';
import path from 'path';
import { IMAGES_DIR } from '../database.js';

const THUMB_MAX_WIDTH = 400;

export async function generateThumbnail(imageId, inputPath) {
  const thumbPath = path.join(IMAGES_DIR, `${imageId}_thumb.webp`);
  const metadata = await sharp(inputPath).metadata();
  await sharp(inputPath)
    .resize({ width: THUMB_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(thumbPath);
  return {
    thumbPath,
    width: metadata.width,
    height: metadata.height,
    size: metadata.size,
  };
}
