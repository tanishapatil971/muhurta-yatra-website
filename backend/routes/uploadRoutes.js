const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const router = express.Router();
const { supabaseAdmin, STORAGE_BUCKET } = require('../config/supabase');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB limit for Vercel serverless requests
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
    cb(null, true);
  },
});

function extractBucketPath(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length).split('?')[0]);
}

// POST /api/upload - Admin only: upload (or replace) a photo in Supabase Storage
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
  upload.single('image')(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Photo must be smaller than 4 MB.' });
      }
      return res.status(400).json({ message: uploadErr.message || 'Invalid image upload.' });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No image file provided.' });
      }

      const ext = MIME_TO_EXT[req.file.mimetype] || path.extname(req.file.originalname).toLowerCase() || '.jpg';
      const fileName = `tours/${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

      const { error: storageError } = await supabaseAdmin.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false,
        });

      if (storageError) {
        return res.status(500).json({ message: 'Failed to upload photo to storage.' });
      }

      // If replacing an existing photo in our bucket, remove the old file
      const oldPath = extractBucketPath(req.body?.oldImageUrl);
      if (oldPath) {
        await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([oldPath]);
      }

      const { data: publicData } = supabaseAdmin.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(fileName);

      res.status(200).json({
        success: true,
        imageUrl: publicData.publicUrl,
        path: fileName,
      });
    } catch (err) {
      res.status(500).json({ message: 'Failed to upload photo.' });
    }
  });
});

// DELETE /api/upload - Admin only: delete a photo from Supabase Storage
router.delete('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const objectPath = extractBucketPath(req.body?.imageUrl);
    if (!objectPath) {
      return res.status(200).json({ success: true });
    }

    const { error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([objectPath]);
    if (error) {
      return res.status(500).json({ message: 'Failed to delete photo from storage.' });
    }

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete photo.' });
  }
});

module.exports = router;
