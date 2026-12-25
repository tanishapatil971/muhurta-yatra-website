const mongoose = require('mongoose');
const Package = require('../models/Package');
const { prepareCreatePhotos, applyUpdatePhotos } = require('../utils/photoHelper');

// Dummy data for fallback if MongoDB is not connected
const DUMMY_PACKAGES = [
  {
    _id: 'dummy_1',
    destination: 'Ujjain & Omkareshwar',
    price: 15500,
    maxPeople: 12,
    image: 'https://images.unsplash.com/photo-1544015759-111fb4372986?q=80&w=2670',
    duration: '3 Days / 2 Nights',
    description: 'Experience the spiritual essence of Shipra river and the ancient Jyotirlingas.',
    itinerary: ['Arrival at Ujjain', 'Omkareshwar Visit', 'Departure'],
    emoji: '🕉️',
    status: 'Bookable'
  },
  {
    _id: 'dummy_2',
    destination: 'Maharashtra Forts Expedition',
    price: 8900,
    maxPeople: 20,
    image: 'https://images.unsplash.com/photo-1610448154563-7182962f074d?q=80&w=2670',
    duration: '4 Days / 3 Nights',
    description: 'A historical journey through Sinhagad, Raigad, and Lohagad.',
    itinerary: ['Sinhagad Trek', 'Raigad Exploration', 'Lohagad History', 'Return'],
    emoji: '🏰',
    status: 'Active'
  },
  {
    _id: 'dummy_3',
    destination: 'Goa Coastal Retreat',
    price: 22000,
    maxPeople: 8,
    image: 'https://images.unsplash.com/photo-1512341689857-198e7e2f3ca8?q=80&w=2670',
    duration: '5 Days / 4 Nights',
    description: 'Relax on the pristine beaches and explore the Portuguese heritage.',
    itinerary: ['North Goa Beaches', 'South Goa Relaxation', 'Old Goa Tour', 'Departure'],
    emoji: '🏖️',
    status: 'Premium'
  }
];

const Place = require('../models/Place'); // Support fallback mapping

// @desc Get all packages (with fallback support)
// @route GET /api/packages
exports.getPackages = async (req, res) => {
  try {
    // Check if MongoDB is connected (readyState 1 = connected)
    const isDbConnected = mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      console.warn("⚠️  [DATABASE] MongoDB is not connected. API will return 503.");
      return res.status(503).json({ message: "Database not connected" });
    }

    let packages = await Package.find().lean().sort({ createdAt: -1 });
    
    // Fallback logic for images only, not the data itself.
    const places = await Place.find().lean();
    packages = packages.map(pkg => {
      if (!pkg.image || pkg.image === "") {
        // Try to match place.name to package.destination
        const matchingPlace = places.find(p => p.name.toLowerCase() === pkg.destination.toLowerCase());
        if (matchingPlace && matchingPlace.img) {
          pkg.image = matchingPlace.img;
        }
      }
      return pkg;
    });

    console.log(`✅ [DATABASE] Fetched ${packages.length} packages from MongoDB.`);
    res.status(200).json(packages);
  } catch (error) {
    console.error("❌ [ERROR] Error fetching packages:", error.message);
    // If some database error occurs but technically connected, we still provide fallback if DB is empty/fails
    console.warn("⚠️  [FALLBACK] Returning dummy data due to fetch error.");
    res.status(200).json(DUMMY_PACKAGES);
  }
};

// @desc Create a new package
exports.createPackage = async (req, res) => {
  try {
    const { photos, primary, error } = prepareCreatePhotos(req.body, 'image');
    if (error) {
      return res.status(400).json({ message: error });
    }

    const newPackage = new Package({
      ...req.body,
      image: primary,
      images: photos,
      photosLocked: true,
    });
    const savedPackage = await newPackage.save();
    res.status(201).json(savedPackage);
  } catch (error) {
    res.status(500).json({ message: 'Error creating package', error: error.message });
  }
};

// @desc Update a package
exports.updatePackage = async (req, res) => {
  try {
    // 🧱 PREVENT UPDATING DUMMY DATA
    if (req.params.id && String(req.params.id).startsWith('dummy_')) {
      return res.status(403).json({ 
        message: 'Forbidden: Cannot update demo data. Please connect to MongoDB to manage real packages.' 
      });
    }

    const existing = await Package.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Package not found' });

    const updateData = { ...req.body };
    const { photoSet, error } = applyUpdatePhotos(existing, req.body, updateData, 'image');
    if (error) {
      return res.status(400).json({ message: error });
    }

    const dbUpdate = { $set: { ...updateData, ...photoSet } };

    const updatedPackage = await Package.findByIdAndUpdate(
      req.params.id, 
      dbUpdate, 
      { new: true, runValidators: true } // Ensures new partial document is returned safely
    );
    
    res.json(updatedPackage);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc Delete a package
exports.deletePackage = async (req, res) => {
  try {
    // 🧱 PREVENT DELETING DUMMY DATA
    if (req.params.id && String(req.params.id).startsWith('dummy_')) {
      return res.status(403).json({ 
        message: 'Forbidden: Cannot delete demo data.' 
      });
    }

    const deletedPackage = await Package.findByIdAndDelete(req.params.id);
    if (!deletedPackage) return res.status(404).json({ message: 'Package not found' });
    res.json({ message: 'Package deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
