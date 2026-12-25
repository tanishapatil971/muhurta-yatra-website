const { supabaseAdmin } = require('../config/supabase');
const {
  MAX_PHOTOS,
  normalizePhotoList,
  cleanupUnusedPhotos,
} = require('../utils/storageHelper');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function isAdminRequest(req) {
  try {
    const authHeader = req.header('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return false;
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return false;
    return data.user.app_metadata?.role === 'admin';
  } catch {
    return false;
  }
}

function toSlugBase(text) {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'tour';
}

async function generateUniqueSlug(destination) {
  const base = toSlugBase(destination);
  let candidate = base;
  let counter = 2;

  while (true) {
    const { data } = await supabaseAdmin
      .from('packages')
      .select('id')
      .eq('slug', candidate)
      .maybeSingle();

    if (!data) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

function sanitizeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((s) => String(s || '').trim()).filter(Boolean);
}

function sanitizeDates(arr) {
  if (!Array.isArray(arr)) return [];
  const valid = arr
    .map((d) => String(d || '').trim())
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  return Array.from(new Set(valid)).sort();
}

function sanitizeFaqs(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => ({
      question: String(item?.question || '').trim(),
      answer: String(item?.answer || '').trim(),
    }))
    .filter((item) => item.question && item.answer);
}

function mapPackage(row) {
  if (!row) return null;
  const images = normalizePhotoList(row.images, row.image);
  return {
    _id: row.id,
    id: row.id,
    slug: row.slug || row.id,
    destination: row.destination,
    price: Number(row.price) || 0,
    maxPeople: Number(row.max_people) || 1,
    image: images[0] || '',
    images,
    duration: row.duration || '',
    description: row.description || '',
    itinerary: Array.isArray(row.itinerary) ? row.itinerary : [],
    transport: row.transport || '',
    tripType: row.trip_type === 'fixed' ? 'fixed' : 'custom',
    departureDates: Array.isArray(row.departure_dates) ? row.departure_dates : [],
    pickupPoint: row.pickup_point || '',
    inclusions: Array.isArray(row.inclusions) ? row.inclusions : [],
    exclusions: Array.isArray(row.exclusions) ? row.exclusions : [],
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    status: row.status || 'Active',
    emoji: row.emoji || '✈️',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// @desc Get all packages (public sees Active only; admin sees all)
// @route GET /api/packages
exports.getPackages = async (req, res) => {
  try {
    const isAdmin = await isAdminRequest(req);
    let query = supabaseAdmin
      .from('packages')
      .select('*')
      .order('created_at', { ascending: false });

    if (!isAdmin) {
      query = query.eq('status', 'Active');
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ message: 'Unable to load travel packages.' });
    }

    res.status(200).json((data || []).map(mapPackage));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load travel packages.' });
  }
};

// @desc Get single package by slug or id
// @route GET /api/packages/:slugOrId
exports.getPackageBySlugOrId = async (req, res) => {
  try {
    const { slugOrId } = req.params;
    const isAdmin = await isAdminRequest(req);

    let data = null;
    let error = null;

    if (UUID_REGEX.test(slugOrId)) {
      const resById = await supabaseAdmin
        .from('packages')
        .select('*')
        .eq('id', slugOrId)
        .maybeSingle();
      data = resById.data;
      error = resById.error;
    }

    if (!data && !error) {
      const resBySlug = await supabaseAdmin
        .from('packages')
        .select('*')
        .eq('slug', slugOrId)
        .maybeSingle();
      data = resBySlug.data;
      error = resBySlug.error;
    }

    if (error) {
      return res.status(500).json({ message: 'Unable to load tour details.' });
    }

    if (!data || (!isAdmin && data.status !== 'Active')) {
      return res.status(404).json({ message: 'Tour not found.' });
    }

    res.status(200).json(mapPackage(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load tour details.' });
  }
};

// @desc Create a new package
// @route POST /api/packages
exports.createPackage = async (req, res) => {
  try {
    const {
      destination,
      price,
      maxPeople,
      image,
      images,
      duration,
      description,
      itinerary,
      transport,
      tripType,
      departureDates,
      pickupPoint,
      inclusions,
      exclusions,
      faqs,
      status,
      emoji,
    } = req.body;

    if (!destination || String(destination).trim() === '') {
      return res.status(400).json({ message: 'Destination is required.' });
    }

    const photoList = normalizePhotoList(images, image);
    if (photoList.length > MAX_PHOTOS) {
      return res.status(400).json({ message: `Maximum ${MAX_PHOTOS} photos allowed.` });
    }

    const slug = await generateUniqueSlug(destination);

    const payload = {
      slug,
      destination: String(destination).trim(),
      price: Number(price) || 0,
      max_people: Number(maxPeople) || 1,
      image: photoList[0] || '',
      images: photoList,
      duration: typeof duration === 'string' ? duration.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
      itinerary: sanitizeStringArray(itinerary),
      transport: typeof transport === 'string' ? transport.trim() : '',
      trip_type: tripType === 'fixed' ? 'fixed' : 'custom',
      departure_dates: sanitizeDates(departureDates),
      pickup_point: typeof pickupPoint === 'string' ? pickupPoint.trim() : '',
      inclusions: sanitizeStringArray(inclusions),
      exclusions: sanitizeStringArray(exclusions),
      faqs: sanitizeFaqs(faqs),
      status: typeof status === 'string' && status.trim() ? status.trim() : 'Active',
      emoji: typeof emoji === 'string' && emoji.trim() ? emoji.trim() : '✈️',
    };

    const { data, error } = await supabaseAdmin
      .from('packages')
      .insert(payload)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: 'Unable to create package.' });
    }

    res.status(201).json(mapPackage(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to create package.' });
  }
};

// @desc Update a package (never changes existing slug)
// @route PATCH /api/packages/:id
exports.updatePackage = async (req, res) => {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('packages')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchError) {
      return res.status(500).json({ message: 'Unable to update package.' });
    }
    if (!existing) {
      return res.status(404).json({ message: 'Package not found.' });
    }

    const {
      destination,
      price,
      maxPeople,
      image,
      images,
      duration,
      description,
      itinerary,
      transport,
      tripType,
      departureDates,
      pickupPoint,
      inclusions,
      exclusions,
      faqs,
      status,
      emoji,
      removeImage,
    } = req.body;

    const updates = { updated_at: new Date().toISOString() };

    // Keep existing slug unchanged so shared links keep working; backfill only if missing
    if (!existing.slug) {
      updates.slug = await generateUniqueSlug(destination || existing.destination);
    }

    if (destination !== undefined) updates.destination = String(destination).trim();
    if (price !== undefined) updates.price = Number(price) || 0;
    if (maxPeople !== undefined) updates.max_people = Number(maxPeople) || 1;
    if (duration !== undefined) updates.duration = String(duration).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (itinerary !== undefined) updates.itinerary = sanitizeStringArray(itinerary);
    if (transport !== undefined) updates.transport = String(transport).trim();
    if (tripType !== undefined) updates.trip_type = tripType === 'fixed' ? 'fixed' : 'custom';
    if (departureDates !== undefined) updates.departure_dates = sanitizeDates(departureDates);
    if (pickupPoint !== undefined) updates.pickup_point = String(pickupPoint).trim();
    if (inclusions !== undefined) updates.inclusions = sanitizeStringArray(inclusions);
    if (exclusions !== undefined) updates.exclusions = sanitizeStringArray(exclusions);
    if (faqs !== undefined) updates.faqs = sanitizeFaqs(faqs);
    if (status !== undefined) updates.status = String(status).trim();
    if (emoji !== undefined) updates.emoji = String(emoji).trim();

    const oldPhotos = normalizePhotoList(existing.images, existing.image);
    let nextPhotos = oldPhotos;

    if (Array.isArray(images)) {
      nextPhotos = normalizePhotoList(images, '');
      if (nextPhotos.length > MAX_PHOTOS) {
        return res.status(400).json({ message: `Maximum ${MAX_PHOTOS} photos allowed.` });
      }
      updates.images = nextPhotos;
      updates.image = nextPhotos[0] || '';
    } else if (removeImage === true) {
      nextPhotos = [];
      updates.images = [];
      updates.image = '';
    } else if (typeof image === 'string' && image.trim() !== '') {
      nextPhotos = normalizePhotoList([image.trim()], '');
      updates.images = nextPhotos;
      updates.image = nextPhotos[0] || '';
    }

    const { data, error } = await supabaseAdmin
      .from('packages')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: 'Unable to update package.' });
    }

    const removedUrls = oldPhotos.filter((url) => !nextPhotos.includes(url));
    await cleanupUnusedPhotos(removedUrls);

    res.json(mapPackage(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to update package.' });
  }
};

// @desc Delete a package
// @route DELETE /api/packages/:id
exports.deletePackage = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('packages')
      .delete()
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to delete package.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Package not found.' });
    }

    const oldPhotos = normalizePhotoList(data.images, data.image);
    await cleanupUnusedPhotos(oldPhotos);

    res.json({ message: 'Package deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Unable to delete package.' });
  }
};
