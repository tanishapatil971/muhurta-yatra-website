const express = require('express');
const router = express.Router();
const packageController = require('../controllers/packageController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

// GET /api/packages - Get all packages (public sees Active only; admin sees all)
router.get('/', packageController.getPackages);

// GET /api/packages/:slugOrId - Get single package by slug or id
router.get('/:slugOrId', packageController.getPackageBySlugOrId);

// POST /api/packages - Create a new package
router.post('/', authMiddleware, adminMiddleware, packageController.createPackage);

// PATCH /api/packages/:id - Update a package
router.patch('/:id', authMiddleware, adminMiddleware, packageController.updatePackage);

// DELETE /api/packages/:id - Delete a package
router.delete('/:id', authMiddleware, adminMiddleware, packageController.deletePackage);

module.exports = router;
