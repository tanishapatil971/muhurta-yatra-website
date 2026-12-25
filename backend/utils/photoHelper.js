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

function prepareCreatePhotos(body, primaryKey) {
  const photos = normalizePhotoList(body.images, body[primaryKey]);
  if (photos.length > MAX_PHOTOS) {
    return { error: `Maximum ${MAX_PHOTOS} photos allowed.` };
  }
  return {
    photos,
    primary: photos[0] || '',
  };
}

function applyUpdatePhotos(existing, rawBody, updateData, primaryKey) {
  delete updateData.image;
  delete updateData.img;
  delete updateData.images;
  delete updateData.removeImage;
  delete updateData.photosLocked;

  // Once locked, photo changes are strictly ignored
  if (existing.photosLocked === true) {
    return { photoSet: {} };
  }

  const existingPhotos = normalizePhotoList(existing.images, existing[primaryKey]);
  const hasIncomingImages = Array.isArray(rawBody.images) && rawBody.images.length > 0;
  const hasIncomingPrimary = typeof rawBody[primaryKey] === 'string' && rawBody[primaryKey].trim() !== '';

  if (!hasIncomingImages && !hasIncomingPrimary) {
    return { photoSet: {} };
  }

  const incomingPhotos = normalizePhotoList(rawBody.images, rawBody[primaryKey]);
  const combined = normalizePhotoList([...existingPhotos, ...incomingPhotos]);

  if (combined.length > MAX_PHOTOS) {
    return { error: `Maximum ${MAX_PHOTOS} photos allowed.` };
  }

  const addedNewPhoto = combined.some((url) => !existingPhotos.includes(url));
  if (!addedNewPhoto) {
    return { photoSet: {} };
  }

  return {
    photoSet: {
      images: combined,
      [primaryKey]: combined[0] || existing[primaryKey] || '',
      photosLocked: true,
    },
  };
}

module.exports = {
  MAX_PHOTOS,
  normalizePhotoList,
  prepareCreatePhotos,
  applyUpdatePhotos,
};
