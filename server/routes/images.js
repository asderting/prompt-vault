import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { db, IMAGES_DIR } from '../database.js';
import { generateThumbnail } from '../services/thumbnail.js';

const router = Router();

const upload = multer({ dest: path.join(IMAGES_DIR, 'tmp') });

// Upload images to a prompt
router.post('/upload/:promptId', upload.array('images', 50), async (req, res) => {
  const { promptId } = req.params;
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(promptId);
  if (!prompt) return res.status(404).json({ error: 'Prompt not found' });

  const results = [];
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max FROM images WHERE prompt_id = ?').get(promptId);
  let sortOrder = maxOrder.max + 1;

  for (const file of req.files) {
    const id = uuidv4();
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const destPath = path.join(IMAGES_DIR, `${id}${ext}`);

    // Move from tmp to final location
    fs.renameSync(file.path, destPath);

    // Generate thumbnail
    let meta = { width: 0, height: 0, size: 0 };
    try {
      meta = await generateThumbnail(id, destPath);
    } catch (err) {
      console.error('Thumbnail generation failed:', err.message);
    }

    db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, promptId, file.originalname, meta.width, meta.height, file.size, sortOrder++);

    results.push({ id, filename: file.originalname, width: meta.width, height: meta.height, size: file.size, sort_order: sortOrder - 1 });
  }

  res.json(results);
});

// Serve full image
router.get('/:id/full', (req, res) => {
  const image = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
  if (!image) return res.status(404).json({ error: 'Not found' });

  const ext = path.extname(image.filename).toLowerCase() || '.png';
  const filePath = path.join(IMAGES_DIR, `${image.id}${ext}`);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.sendFile(filePath);
});

// Serve thumbnail
router.get('/:id/thumb', (req, res) => {
  const thumbPath = path.join(IMAGES_DIR, `${req.params.id}_thumb.webp`);
  if (fs.existsSync(thumbPath)) {
    return res.sendFile(thumbPath);
  }
  // Fallback: serve full image
  const image = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
  if (!image) return res.status(404).json({ error: 'Not found' });
  const ext = path.extname(image.filename).toLowerCase() || '.png';
  const filePath = path.join(IMAGES_DIR, `${image.id}${ext}`);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.sendFile(filePath);
});

// Delete image
router.delete('/:id', (req, res) => {
  const image = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
  if (!image) return res.status(404).json({ error: 'Not found' });

  db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);

  const ext = path.extname(image.filename).toLowerCase() || '.png';
  const fullPath = path.join(IMAGES_DIR, `${image.id}${ext}`);
  const thumbPath = path.join(IMAGES_DIR, `${image.id}_thumb.webp`);
  try { fs.unlinkSync(fullPath); } catch {}
  try { fs.unlinkSync(thumbPath); } catch {}

  res.json({ ok: true, deletedImage: image });
});

// Reorder images
router.put('/reorder', (req, res) => {
  const { order } = req.body;
  const stmt = db.prepare('UPDATE images SET sort_order = ? WHERE id = ?');
  const transaction = db.transaction((items) => {
    for (const item of items) {
      stmt.run(item.sort_order, item.id);
    }
  });
  transaction(order);
  res.json({ ok: true });
});

// Set image as prompt cover
router.put('/:id/set-cover', (req, res) => {
  const image = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
  if (!image) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE prompts SET cover_image_id = ? WHERE id = ?').run(req.params.id, image.prompt_id);
  res.json({ ok: true });
});

// Re-insert image (for undo)
router.post('/restore', async (req, res) => {
  const { image } = req.body;
  if (!image) return res.status(400).json({ error: 'No image data' });
  db.prepare('INSERT OR REPLACE INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(image.id, image.prompt_id, image.filename, image.width, image.height, image.size, image.sort_order);
  res.json({ ok: true });
});

export default router;
