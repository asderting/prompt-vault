import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { db, IMAGES_DIR } from '../database.js';
import { extractPngMetadata } from '../services/png-parser.js';
import { generateThumbnail } from '../services/thumbnail.js';

const router = Router();
const upload = multer({ dest: path.join(IMAGES_DIR, 'tmp') });

// Extract metadata from uploaded PNG
router.post('/extract', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const metadata = extractPngMetadata(req.file.path);
    // Clean up tmp file
    fs.unlinkSync(req.file.path);
    res.json({ filename: req.file.originalname, ...metadata });
  } catch (err) {
    try { fs.unlinkSync(req.file.path); } catch {}
    res.status(500).json({ error: err.message });
  }
});

// Create prompt from PNG
router.post('/create-prompt', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { category_id } = req.body;
  if (!category_id) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).json({ error: 'category_id required' });
  }

  try {
    const metadata = extractPngMetadata(req.file.path);

    // Create prompt
    const promptId = uuidv4();
    const title = path.basename(req.file.originalname, path.extname(req.file.originalname));
    const promptText = metadata.parsed?.positive || metadata.raw || '';
    let notes = '';
    if (metadata.parsed?.negative) {
      notes += `Negative: ${metadata.parsed.negative}\n`;
    }
    if (metadata.parsed?.settings) {
      const settingsStr = Object.entries(metadata.parsed.settings)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      if (settingsStr) notes += `\n${settingsStr}`;
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(category_id);
    db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
      .run(promptId, category_id, title, promptText, notes.trim(), maxOrder.next);

    // Save image
    const imageId = uuidv4();
    const ext = path.extname(req.file.originalname).toLowerCase() || '.png';
    const destPath = path.join(IMAGES_DIR, `${imageId}${ext}`);
    fs.renameSync(req.file.path, destPath);

    let meta = { width: 0, height: 0 };
    try {
      meta = await generateThumbnail(imageId, destPath);
    } catch {}

    db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(imageId, promptId, req.file.originalname, meta.width, meta.height, req.file.size, 0);

    // Set as cover
    db.prepare('UPDATE prompts SET cover_image_id = ? WHERE id = ?').run(imageId, promptId);

    const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(promptId);
    res.json({ prompt, metadata, imageId });
  } catch (err) {
    try { fs.unlinkSync(req.file.path); } catch {}
    res.status(500).json({ error: err.message });
  }
});

export default router;
