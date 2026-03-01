import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database.js';

const router = Router();

// List all categories
router.get('/', (req, res) => {
  const categories = db.prepare(`
    SELECT c.*,
      (SELECT COUNT(*) FROM prompts WHERE category_id = c.id) as prompt_count,
      (SELECT i.id FROM images i
       JOIN prompts p ON i.prompt_id = p.id
       WHERE p.category_id = c.id
       ORDER BY p.sort_order, i.sort_order LIMIT 1) as first_image_id
    FROM categories c
    ORDER BY c.sort_order
  `).all();
  res.json(categories);
});

// Create category
router.post('/', (req, res) => {
  const { name } = req.body;
  const id = uuidv4();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM categories').get();
  db.prepare('INSERT INTO categories (id, name, sort_order) VALUES (?, ?, ?)').run(id, name || 'New Category', maxOrder.next);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.json(category);
});

// Update category
router.put('/:id', (req, res) => {
  const { name, cover_image_id } = req.body;
  const fields = [];
  const values = [];
  if (name !== undefined) { fields.push('name = ?'); values.push(name); }
  if (cover_image_id !== undefined) { fields.push('cover_image_id = ?'); values.push(cover_image_id); }
  if (fields.length === 0) return res.json({ ok: true });
  values.push(req.params.id);
  db.prepare(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  res.json(category);
});

// Reorder categories
router.put('/reorder', (req, res) => {
  const { order } = req.body; // [{id, sort_order}]
  const stmt = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?');
  const transaction = db.transaction((items) => {
    for (const item of items) {
      stmt.run(item.sort_order, item.id);
    }
  });
  transaction(order);
  res.json({ ok: true });
});

// Delete category
router.delete('/:id', (req, res) => {
  // Get all images in this category for cleanup
  const images = db.prepare(`
    SELECT i.* FROM images i
    JOIN prompts p ON i.prompt_id = p.id
    WHERE p.category_id = ?
  `).all(req.params.id);

  // CASCADE will delete prompts and images records
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);

  // Return deleted data for undo
  res.json({ ok: true, deletedImageIds: images.map(i => i.id) });
});

// Get prompts for a category
router.get('/:id/prompts', (req, res) => {
  const prompts = db.prepare(`
    SELECT p.*,
      (SELECT COUNT(*) FROM images WHERE prompt_id = p.id) as image_count,
      (SELECT i.id FROM images i WHERE i.prompt_id = p.id ORDER BY i.sort_order LIMIT 1) as first_image_id
    FROM prompts p
    WHERE p.category_id = ?
    ORDER BY p.sort_order
  `).all(req.params.id);
  res.json(prompts);
});

export default router;
