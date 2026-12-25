const app = require('../backend/server');

/**
 * Vercel Serverless Function entry point.
 */
module.exports = (req, res) => {
  return app(req, res);
};
