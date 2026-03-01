import { Router } from 'express';
import archiver from 'archiver';
import extractZip from 'extract-zip';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { db, IMAGES_DIR, DATA_DIR } from '../database.js';

const router = Router();

// Export vault as ZIP
router.get('/export', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order').all();
  const prompts = db.prepare('SELECT * FROM prompts ORDER BY sort_order').all();
  const images = db.prepare('SELECT * FROM images ORDER BY sort_order').all();

  const manifest = { categories, prompts, images, exportedAt: new Date().toISOString() };

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="prompt-vault-backup.zip"');

  const archive = archiver('zip', { zlib: { level: 5 } });
  archive.pipe(res);

  // Add manifest
  archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

  // Add images
  for (const img of images) {
    const ext = path.extname(img.filename).toLowerCase() || '.png';
    const fullPath = path.join(IMAGES_DIR, `${img.id}${ext}`);
    const thumbPath = path.join(IMAGES_DIR, `${img.id}_thumb.webp`);
    if (fs.existsSync(fullPath)) {
      archive.file(fullPath, { name: `images/${img.id}${ext}` });
    }
    if (fs.existsSync(thumbPath)) {
      archive.file(thumbPath, { name: `images/${img.id}_thumb.webp` });
    }
  }

  archive.finalize();
});

// Import vault from ZIP
router.post('/import', async (req, res) => {
  // Expect raw ZIP body
  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', async () => {
    const buffer = Buffer.concat(chunks);
    const tmpDir = path.join(DATA_DIR, `import_${uuidv4()}`);
    const tmpZip = tmpDir + '.zip';

    try {
      fs.mkdirSync(tmpDir, { recursive: true });
      fs.writeFileSync(tmpZip, buffer);
      await extractZip(tmpZip, { dir: tmpDir });

      const manifestPath = path.join(tmpDir, 'manifest.json');
      if (!fs.existsSync(manifestPath)) {
        throw new Error('Invalid backup: manifest.json not found');
      }

      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

      // Clear existing data
      db.exec('DELETE FROM images');
      db.exec('DELETE FROM prompts');
      db.exec('DELETE FROM categories');

      // Clear existing image files
      const existingFiles = fs.readdirSync(IMAGES_DIR).filter(f => f !== 'tmp');
      for (const f of existingFiles) {
        try { fs.unlinkSync(path.join(IMAGES_DIR, f)); } catch {}
      }

      // Restore categories
      const catStmt = db.prepare('INSERT INTO categories (id, name, cover_image_id, sort_order) VALUES (?, ?, ?, ?)');
      for (const cat of manifest.categories) {
        catStmt.run(cat.id, cat.name, cat.cover_image_id, cat.sort_order);
      }

      // Restore prompts
      const promptStmt = db.prepare('INSERT INTO prompts (id, category_id, title, prompt_text, notes, cover_image_id, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const p of manifest.prompts) {
        promptStmt.run(p.id, p.category_id, p.title, p.prompt_text, p.notes, p.cover_image_id, p.sort_order);
      }

      // Restore images
      const imgStmt = db.prepare('INSERT INTO images (id, prompt_id, filename, width, height, size, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const img of manifest.images) {
        imgStmt.run(img.id, img.prompt_id, img.filename, img.width, img.height, img.size, img.sort_order);
        // Copy image files
        const ext = path.extname(img.filename).toLowerCase() || '.png';
        const srcFull = path.join(tmpDir, 'images', `${img.id}${ext}`);
        const srcThumb = path.join(tmpDir, 'images', `${img.id}_thumb.webp`);
        if (fs.existsSync(srcFull)) {
          fs.copyFileSync(srcFull, path.join(IMAGES_DIR, `${img.id}${ext}`));
        }
        if (fs.existsSync(srcThumb)) {
          fs.copyFileSync(srcThumb, path.join(IMAGES_DIR, `${img.id}_thumb.webp`));
        }
      }

      // Cleanup
      fs.rmSync(tmpDir, { recursive: true, force: true });
      fs.unlinkSync(tmpZip);

      res.json({ ok: true, stats: { categories: manifest.categories.length, prompts: manifest.prompts.length, images: manifest.images.length } });
    } catch (err) {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
      try { fs.unlinkSync(tmpZip); } catch {}
      res.status(500).json({ error: err.message });
    }
  });
});

export default router;
