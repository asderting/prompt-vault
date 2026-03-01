import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { db, IMAGES_DIR } from '../database.js';

const router = Router();

// Create prompt
router.post('/', (req, res) => {
  const { category_id, title, prompt_text, notes } = req.body;
  const id = uuidv4();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(category_id);
  db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, category_id, title || '', prompt_text || '', notes || '', maxOrder.next);
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(id);
  res.json(prompt);
});

// Get single prompt
router.get('/:id', (req, res) => {
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  if (!prompt) return res.status(404).json({ error: 'Not found' });
  res.json(prompt);
});

// Get images for a prompt
router.get('/:id/images', (req, res) => {
  const images = db.prepare('SELECT * FROM images WHERE prompt_id = ? ORDER BY sort_order').all(req.params.id);
  res.json(images);
});

// Update prompt
router.put('/:id', (req, res) => {
  const { title, prompt_text, notes, cover_image_id, category_id } = req.body;
  const fields = [];
  const values = [];
  if (title !== undefined) { fields.push('title = ?'); values.push(title); }
  if (prompt_text !== undefined) { fields.push('prompt_text = ?'); values.push(prompt_text); }
  if (notes !== undefined) { fields.push('notes = ?'); values.push(notes); }
  if (cover_image_id !== undefined) { fields.push('cover_image_id = ?'); values.push(cover_image_id); }
  if (category_id !== undefined) { fields.push('category_id = ?'); values.push(category_id); }
  if (fields.length === 0) return res.json({ ok: true });
  values.push(req.params.id);
  db.prepare(`UPDATE prompts SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  res.json(prompt);
});

// Reorder prompts
router.put('/reorder', (req, res) => {
  const { order } = req.body;
  const stmt = db.prepare('UPDATE prompts SET sort_order = ? WHERE id = ?');
  const transaction = db.transaction((items) => {
    for (const item of items) {
      stmt.run(item.sort_order, item.id);
    }
  });
  transaction(order);
  res.json({ ok: true });
});

// Delete prompt
router.delete('/:id', (req, res) => {
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  const images = db.prepare('SELECT * FROM images WHERE prompt_id = ?').all(req.params.id);

  db.prepare('DELETE FROM prompts WHERE id = ?').run(req.params.id);

  // Delete image files
  for (const img of images) {
    const fullPath = path.join(IMAGES_DIR, `${img.id}${path.extname(img.filename)}`);
    const thumbPath = path.join(IMAGES_DIR, `${img.id}_thumb.webp`);
    try { fs.unlinkSync(fullPath); } catch {}
    try { fs.unlinkSync(thumbPath); } catch {}
  }

  res.json({ ok: true, deletedPrompt: prompt, deletedImages: images });
});

// Copy prompt to another category
router.post('/:id/copy', (req, res) => {
  const { target_category_id } = req.body;
  const source = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  if (!source) return res.status(404).json({ error: 'Not found' });

  const newId = uuidv4();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(target_category_id);

  db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(newId, target_category_id, source.title, source.prompt_text, source.notes, maxOrder.next);

  // Copy images
  const images = db.prepare('SELECT * FROM images WHERE prompt_id = ?').all(req.params.id);
  for (const img of images) {
    const newImgId = uuidv4();
    const ext = path.extname(img.filename);
    const srcPath = path.join(IMAGES_DIR, `${img.id}${ext}`);
    const dstPath = path.join(IMAGES_DIR, `${newImgId}${ext}`);
    const srcThumb = path.join(IMAGES_DIR, `${img.id}_thumb.webp`);
    const dstThumb = path.join(IMAGES_DIR, `${newImgId}_thumb.webp`);

    try { fs.copyFileSync(srcPath, dstPath); } catch {}
    try { fs.copyFileSync(srcThumb, dstThumb); } catch {}

    db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(newImgId, newId, img.filename, img.width, img.height, img.size, img.sort_order);
  }

  const newPrompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(newId);
  res.json(newPrompt);
});

// Move prompt to another category
router.post('/:id/move', (req, res) => {
  const { target_category_id } = req.body;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(target_category_id);
  db.prepare('UPDATE prompts SET category_id = ?, sort_order = ? WHERE id = ?').run(target_category_id, maxOrder.next, req.params.id);
  const prompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  res.json(prompt);
});

// Duplicate prompt
router.post('/:id/duplicate', (req, res) => {
  const { include_images } = req.body;
  const source = db.prepare('SELECT * FROM prompts WHERE id = ?').get(req.params.id);
  if (!source) return res.status(404).json({ error: 'Not found' });

  const newId = uuidv4();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(source.category_id);

  db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(newId, source.category_id, source.title + ' (copy)', source.prompt_text, source.notes, maxOrder.next);

  if (include_images) {
    const images = db.prepare('SELECT * FROM images WHERE prompt_id = ?').all(req.params.id);
    for (const img of images) {
      const newImgId = uuidv4();
      const ext = path.extname(img.filename);
      const srcPath = path.join(IMAGES_DIR, `${img.id}${ext}`);
      const dstPath = path.join(IMAGES_DIR, `${newImgId}${ext}`);
      const srcThumb = path.join(IMAGES_DIR, `${img.id}_thumb.webp`);
      const dstThumb = path.join(IMAGES_DIR, `${newImgId}_thumb.webp`);

      try { fs.copyFileSync(srcPath, dstPath); } catch {}
      try { fs.copyFileSync(srcThumb, dstThumb); } catch {}

      db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(newImgId, newId, img.filename, img.width, img.height, img.size, img.sort_order);
    }
  }

  const newPrompt = db.prepare('SELECT * FROM prompts WHERE id = ?').get(newId);
  res.json(newPrompt);
});

// Bulk action
router.post('/bulk', (req, res) => {
  const { action, prompt_ids, target_category_id } = req.body;

  if (action === 'delete') {
    for (const pid of prompt_ids) {
      const images = db.prepare('SELECT * FROM images WHERE prompt_id = ?').all(pid);
      db.prepare('DELETE FROM prompts WHERE id = ?').run(pid);
      for (const img of images) {
        const fullPath = path.join(IMAGES_DIR, `${img.id}${path.extname(img.filename)}`);
        const thumbPath = path.join(IMAGES_DIR, `${img.id}_thumb.webp`);
        try { fs.unlinkSync(fullPath); } catch {}
        try { fs.unlinkSync(thumbPath); } catch {}
      }
    }
  } else if (action === 'move') {
    for (const pid of prompt_ids) {
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(target_category_id);
      db.prepare('UPDATE prompts SET category_id = ?, sort_order = ? WHERE id = ?').run(target_category_id, maxOrder.next, pid);
    }
  } else if (action === 'copy') {
    for (const pid of prompt_ids) {
      // Reuse single copy logic inline
      const source = db.prepare('SELECT * FROM prompts WHERE id = ?').get(pid);
      if (!source) continue;
      const newId = uuidv4();
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM prompts WHERE category_id = ?').get(target_category_id);
      db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
        .run(newId, target_category_id, source.title, source.prompt_text, source.notes, maxOrder.next);
      const images = db.prepare('SELECT * FROM images WHERE prompt_id = ?').all(pid);
      for (const img of images) {
        const newImgId = uuidv4();
        const ext = path.extname(img.filename);
        try { fs.copyFileSync(path.join(IMAGES_DIR, `${img.id}${ext}`), path.join(IMAGES_DIR, `${newImgId}${ext}`)); } catch {}
        try { fs.copyFileSync(path.join(IMAGES_DIR, `${img.id}_thumb.webp`), path.join(IMAGES_DIR, `${newImgId}_thumb.webp`)); } catch {}
        db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(newImgId, newId, img.filename, img.width, img.height, img.size, img.sort_order);
      }
    }
  }

  res.json({ ok: true });
});

export default router;
