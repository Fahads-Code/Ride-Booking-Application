const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const rideController = require('../controllers/ride.controller');
const authMiddleWare = require('../middlewares/auth.middleware');

router.post("/create",
    authMiddleWare.checkUserIsLoggedIn,
    body('pickup').isString().isLength({ min: 3 }).withMessage('Invalid pickup address'),
    body('destination').isString().isLength({ min: 3 }).withMessage('Invalid destination address'),
    body('vehicleType').isString().isIn(['car', 'auto', 'motorcycle']).withMessage('Invalid Vehicle Type'),
    rideController.createRide
)

router.get('/get-fare', authMiddleWare.checkUserIsLoggedIn,
    query('pickup').isString().isLength({ min: 3 }).withMessage('Invalid Pickup'),
    query('destination').isString().isLength({ min: 3 }).withMessage('Invalid destination'),
    rideController.getFare)

router.get('/nearby-captains', authMiddleWare.checkUserIsLoggedIn,
    query('pickup').optional().isString().isLength({ min: 3 }).withMessage('Invalid pickup address'),
    query('radiusKm').optional().isInt({ min: 1, max: 50 }).withMessage('Radius must be between 1 and 50 km'),
    query('lat').optional().isFloat().withMessage('Invalid latitude'),
    query('lng').optional().isFloat().withMessage('Invalid longitude'),
    rideController.getNearByCaptains)

router.get('/debug-all-captains', rideController.debugAllCaptains)

module.exports = router;