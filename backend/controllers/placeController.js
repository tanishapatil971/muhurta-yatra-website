const { supabaseAdmin } = require('../config/supabase');

const VALID_CATEGORIES = ['forts', 'hills', 'beaches', 'pilgrim'];

function mapPlace(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    idKey: row.id_key,
    categoryKey: row.category_key,
    name: row.name,
    img: row.img || '',
    desc: row.desc || '',
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    bestTime: row.best_time || '',
    distance: row.distance || '',
    itinerary: Array.isArray(row.itinerary) ? row.itinerary : [],
    food: row.food || '',
    maxCapacity: Number(row.max_capacity) || 15,
    pricePerPerson: Number(row.price_per_person) || 0,
    departureInfo: row.departure_info || '',
    travelDetails: row.travel_details || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// @desc Get all places or categorized places
// @route GET /api/places
exports.getPlaces = async (req, res) => {
  try {
    let query = supabaseAdmin
      .from('places')
      .select('*')
      .order('created_at', { ascending: false });

    if (req.query.category) {
      query = query.eq('category_key', String(req.query.category));
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ message: 'Unable to load destinations.' });
    }

    res.status(200).json((data || []).map(mapPlace));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load destinations.' });
  }
};

// @desc Get single place by idKey
// @route GET /api/places/:idKey
exports.getPlaceByIdKey = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('places')
      .select('*')
      .eq('id_key', req.params.idKey)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to load destination.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Destination not found.' });
    }

    res.status(200).json(mapPlace(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load destination.' });
  }
};

// @desc Create a new place
// @route POST /api/places
exports.createPlace = async (req, res) => {
  try {
    const {
      idKey,
      categoryKey,
      name,
      img,
      desc,
      highlights,
      bestTime,
      distance,
      itinerary,
      food,
      maxCapacity,
      pricePerPerson,
      departureInfo,
      travelDetails,
    } = req.body;

    if (!name || !idKey || !VALID_CATEGORIES.includes(categoryKey)) {
      return res.status(400).json({ message: 'Please provide a valid name, URL key, and category.' });
    }

    const payload = {
      id_key: String(idKey).trim(),
      category_key: categoryKey,
      name: String(name).trim(),
      img: typeof img === 'string' ? img.trim() : '',
      desc: typeof desc === 'string' ? desc.trim() : '',
      highlights: Array.isArray(highlights) ? highlights.filter(Boolean) : [],
      best_time: typeof bestTime === 'string' ? bestTime.trim() : '',
      distance: typeof distance === 'string' ? distance.trim() : '',
      itinerary: Array.isArray(itinerary) ? itinerary.filter(Boolean) : [],
      food: typeof food === 'string' && food.trim() ? food.trim() : undefined,
      max_capacity: Number(maxCapacity) || 15,
      price_per_person: Number(pricePerPerson) || 0,
      departure_info: typeof departureInfo === 'string' && departureInfo.trim() ? departureInfo.trim() : undefined,
      travel_details: typeof travelDetails === 'string' && travelDetails.trim() ? travelDetails.trim() : undefined,
    };

    const { data, error } = await supabaseAdmin
      .from('places')
      .insert(payload)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ message: 'A destination with this URL key already exists.' });
      }
      return res.status(500).json({ message: 'Unable to create destination.' });
    }

    res.status(201).json(mapPlace(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to create destination.' });
  }
};

// @desc Update a place
// @route PATCH /api/places/:id
exports.updatePlace = async (req, res) => {
  try {
    const {
      idKey,
      categoryKey,
      name,
      img,
      desc,
      highlights,
      bestTime,
      distance,
      itinerary,
      food,
      maxCapacity,
      pricePerPerson,
      departureInfo,
      travelDetails,
      removeImage,
    } = req.body;

    const updates = { updated_at: new Date().toISOString() };

    if (idKey !== undefined) updates.id_key = String(idKey).trim();
    if (categoryKey !== undefined) {
      if (!VALID_CATEGORIES.includes(categoryKey)) {
        return res.status(400).json({ message: 'Invalid category.' });
      }
      updates.category_key = categoryKey;
    }
    if (name !== undefined) updates.name = String(name).trim();
    if (desc !== undefined) updates.desc = String(desc).trim();
    if (highlights !== undefined) updates.highlights = Array.isArray(highlights) ? highlights.filter(Boolean) : [];
    if (bestTime !== undefined) updates.best_time = String(bestTime).trim();
    if (distance !== undefined) updates.distance = String(distance).trim();
    if (itinerary !== undefined) updates.itinerary = Array.isArray(itinerary) ? itinerary.filter(Boolean) : [];
    if (food !== undefined) updates.food = String(food).trim();
    if (maxCapacity !== undefined) updates.max_capacity = Number(maxCapacity) || 0;
    if (pricePerPerson !== undefined) updates.price_per_person = Number(pricePerPerson) || 0;
    if (departureInfo !== undefined) updates.departure_info = String(departureInfo).trim();
    if (travelDetails !== undefined) updates.travel_details = String(travelDetails).trim();

    if (removeImage === true) {
      updates.img = '';
    } else if (typeof img === 'string' && img.trim() !== '') {
      updates.img = img.trim();
    }

    const { data, error } = await supabaseAdmin
      .from('places')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ message: 'A destination with this URL key already exists.' });
      }
      return res.status(500).json({ message: 'Unable to update destination.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Destination not found.' });
    }

    res.json(mapPlace(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to update destination.' });
  }
};

// @desc Delete a place
// @route DELETE /api/places/:id
exports.deletePlace = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('places')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to delete destination.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Destination not found.' });
    }

    res.json({ message: 'Destination deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Unable to delete destination.' });
  }
};
