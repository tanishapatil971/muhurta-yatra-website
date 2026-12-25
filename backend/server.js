const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { isSupabaseConfigured } = require('./config/supabase');
const enquiryRoutes = require('./routes/enquiryRoutes');
const packageRoutes = require('./routes/packageRoutes');
const placeRoutes = require('./routes/placeRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const seoRoutes = require('./routes/seoRoutes');

const app = express();
module.exports = app;

const allowedOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));

const dbCheck = (req, res, next) => {
  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      message: 'Service temporarily unavailable.',
    });
  }
  next();
};

app.use('/api/enquiries', dbCheck, enquiryRoutes);
app.use('/api/packages', dbCheck, packageRoutes);
app.use('/api/places', dbCheck, placeRoutes);
app.use('/api/upload', dbCheck, uploadRoutes);

app.get('/api/health', (req, res) => {
  const configured = isSupabaseConfigured();
  res.status(200).json({
    status: 'UP',
    database: configured ? 'CONNECTED' : 'DISCONNECTED',
    timestamp: new Date().toISOString(),
  });
});

app.use('/', seoRoutes);

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Muhurta Yatra Backend listening on port ${PORT}`);
  });
}
