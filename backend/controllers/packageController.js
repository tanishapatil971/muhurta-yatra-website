const { supabaseAdmin } = require('../config/supabase');

function mapPackage(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    destination: row.destination,
    price: Number(row.price) || 0,
    maxPeople: Number(row.max_people) || 1,
    image: row.image || '',
    duration: row.duration || '',
    description: row.description || '',
    itinerary: Array.isArray(row.itinerary) ? row.itinerary : [],
    transport: row.transport || '',
    status: row.status || 'Active',
    emoji: row.emoji || '✈️',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// @desc Get all packages
// @route GET /api/packages
exports.getPackages = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('packages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ message: 'Unable to load travel packages.' });
    }

    res.status(200).json((data || []).map(mapPackage));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load travel packages.' });
  }
};

// @desc Create a new package
// @route POST /api/packages
exports.createPackage = async (req, res) => {
  try {
    const { destination, price, maxPeople, image, duration, description, itinerary, transport, status, emoji } = req.body;

    if (!destination || String(destination).trim() === '') {
      return res.status(400).json({ message: 'Destination is required.' });
    }

    const payload = {
      destination: String(destination).trim(),
      price: Number(price) || 0,
      max_people: Number(maxPeople) || 1,
      image: typeof image === 'string' ? image.trim() : '',
      duration: typeof duration === 'string' ? duration.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
      itinerary: Array.isArray(itinerary) ? itinerary.filter(Boolean) : [],
      transport: typeof transport === 'string' ? transport.trim() : '',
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

// @desc Update a package
// @route PATCH /api/packages/:id
exports.updatePackage = async (req, res) => {
  try {
    const { destination, price, maxPeople, image, duration, description, itinerary, transport, status, emoji, removeImage } = req.body;
    const updates = { updated_at: new Date().toISOString() };

    if (destination !== undefined) updates.destination = String(destination).trim();
    if (price !== undefined) updates.price = Number(price) || 0;
    if (maxPeople !== undefined) updates.max_people = Number(maxPeople) || 1;
    if (duration !== undefined) updates.duration = String(duration).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (itinerary !== undefined) updates.itinerary = Array.isArray(itinerary) ? itinerary.filter(Boolean) : [];
    if (transport !== undefined) updates.transport = String(transport).trim();
    if (status !== undefined) updates.status = String(status).trim();
    if (emoji !== undefined) updates.emoji = String(emoji).trim();

    if (removeImage === true) {
      updates.image = '';
    } else if (typeof image === 'string' && image.trim() !== '') {
      updates.image = image.trim();
    }

    const { data, error } = await supabaseAdmin
      .from('packages')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to update package.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Package not found.' });
    }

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
      .select('id')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to delete package.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Package not found.' });
    }

    res.json({ message: 'Package deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Unable to delete package.' });
  }
};
