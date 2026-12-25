const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  destination: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true
  },
  maxPeople: {
    type: Number,
    required: true
  },
  image: {
    type: String,
    default: ''
  },
  images: {
    type: [String],
    default: [],
    validate: {
      validator: (arr) => !arr || arr.length <= 5,
      message: 'A package can have at most 5 photos.'
    }
  },
  photosLocked: {
    type: Boolean,
    default: false
  },
  duration: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  itinerary: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Package', packageSchema);
