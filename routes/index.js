const express = require('express');
const router = express.Router();
const animalsController = require('../controllers/animalsController');
const requireAuth = require('../middleware/auth');

// PUBLIC: the catalog reads these without login
router.get('/', animalsController.getAnimals);
router.get('/:id', animalsController.getAnimalById);

// PROTECTED: need a logged-in user
router.post('/', requireAuth, animalsController.createAnimal);
router.put('/:id', requireAuth, animalsController.updateAnimal);
router.delete('/:id', requireAuth, animalsController.deleteAnimal);
router.post('/:id/adopt', requireAuth, animalsController.adoptAnimal);

module.exports = router;
