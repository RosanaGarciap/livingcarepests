const express = require('express');
const router = express.Router();
const adoptersController = require('../controllers/adoptersController');
const requireAuth = require('../middleware/auth');

// Adopters hold personal data (email, phone, address): every route needs login
router.use(requireAuth);

// GET
router.get('/', adoptersController.getAdopters);
router.get('/:id', adoptersController.getAdopterById);
// POST
router.post('/', adoptersController.createAdopter);
// PUT - UPDATE
router.put('/:id', adoptersController.updateAdopter);
// DELETE
router.delete('/:id', adoptersController.deleteAdopter);
module.exports = router;