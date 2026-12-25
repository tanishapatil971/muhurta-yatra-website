const { supabaseAdmin, STORAGE_BUCKET } = require('../config/supabase');

const MAX_PHOTOS = 5;

function normalizePhotoList(images, primaryPhoto) {
  const result = [];
  const seen = new Set();

  const addUrl = (url) => {
    if (typeof url !== 'string') return;
    const trimmed = url.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    result.push(trimmed);
  };

  if (Array.isArray(images)) {
    images.forEach(addUrl);
  }
  addUrl(primaryPhoto);

  return result;
}

function extractBucketPath(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length).split('?')[0]);
}

async function isUrlStillReferenced(url) {
  const [{ data: pkgRows }, { data: placeRows }] = await Promise.all([
    supabaseAdmin.from('packages').select('id, image, images'),
    supabaseAdmin.from('places').select('id, img, images'),
  ]);

  const allUrls = new Set();
  for (const row of pkgRows || []) {
    if (row.image) allUrls.add(row.image);
    for (const u of row.images || []) allUrls.add(u);
  }
  for (const row of placeRows || []) {
    if (row.img) allUrls.add(row.img);
    for (const u of row.images || []) allUrls.add(u);
  }

  return allUrls.has(url);
}

/**
 * Deletes removed bucket photos only after DB save/delete succeeds
 * and only if no other package or place still references the URL.
 */
async function cleanupUnusedPhotos(removedUrls) {
  const uniqueRemoved = Array.from(new Set((removedUrls || []).filter(Boolean)));
  if (uniqueRemoved.length === 0) return;

  const pathsToDelete = [];
  for (const url of uniqueRemoved) {
    const objectPath = extractBucketPath(url);
    if (!objectPath) continue;
    const stillUsed = await isUrlStillReferenced(url);
    if (!stillUsed) {
      pathsToDelete.push(objectPath);
    }
  }

  if (pathsToDelete.length > 0) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(pathsToDelete);
  }
}

module.exports = {
  MAX_PHOTOS,
  normalizePhotoList,
  extractBucketPath,
  cleanupUnusedPhotos,
};
