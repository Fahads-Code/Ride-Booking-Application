const rideService = require('../services/ride.service');
const mapsService = require('../services/maps.service');
const { validationResult } = require('express-validator');
const { emitRideRequestToNearbyCaptains } = require('../socket');

module.exports.createRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { userId, pickup, destination, vehicleType, pickupLocation } = req.body;

    try {
        console.log('\n' + '='.repeat(80));
        console.log('🎯 NEW RIDE REQUEST INITIATED');
        console.log('='.repeat(80));
        console.log(`👤 User: ${req.user.fullName.firstName} ${req.user.fullName.lastName}`);
        console.log(`📧 User Email: ${req.user.email}`);
        console.log(`📍 Pickup: ${pickup}`);
        console.log(`📍 Destination: ${destination}`);
        console.log(`🚗 Vehicle Type: ${vehicleType}`);
        console.log(`📡 User GPS: ${pickupLocation ? `Lat ${pickupLocation.lat}, Lng ${pickupLocation.lng}` : 'NOT PROVIDED - will geocode address'}`);

        const ride = await rideService.createRide({ user: req.user._id, pickup, destination, vehicleType, pickupLocation })

        console.log(`💰 Estimated Fare: Rs. ${ride.fare}`);
        console.log(`🆔 Ride ID: ${ride._id}`);
        console.log('='.repeat(80));

        const userName = `${req.user.fullName.firstName || ''} ${req.user.fullName.lastName || ''}`.trim();

        // Send ride request to nearby captains within 2km
        const nearbyCaptains = await emitRideRequestToNearbyCaptains({
            _id: ride._id,
            userId: ride.user,
            userName: userName || 'Passenger',
            pickup: ride.pickup,
            destination: ride.destination,
            fare: ride.fare,
            vehicleType,
            status: ride.status,
            ignoredBy: ride.ignoredBy || [],
            pickupLocation: ride.pickupLocation || pickupLocation || null,
            destinationLocation: ride.destinationLocation || null,
        }, pickup, 2, pickupLocation); // 2km radius, with user GPS coords if available

        // Sanitize captain info before sending to user
        const sanitizedCaptains = (nearbyCaptains || []).map((captain) => ({
            _id: captain._id,
            fullName: captain.fullName,
            vehicle: captain.vehicle,
            distance: captain.distance,
        }));

        console.log(`👥 Returning ${sanitizedCaptains.length} nearby captain(s) to user`);

        return res.status(201).json({
            ...ride.toObject(),
            nearbyCaptains: sanitizedCaptains,
        });
    }
    catch (err) {
        console.error('❌ Error creating ride:', err.message);
        return res.status(500).json({ message: err.message });
    }
}

module.exports.getFare = async (req, res) => {
    const { pickup, destination } = req.query;

    if (!pickup || !destination) {
        return res.status(400).json({ message: "Pickup and destination are required" });
    }

    try {
        const fare = await rideService.getFare(pickup, destination);
        return res.status(201).json(fare);
    }
    catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

module.exports.getNearByCaptains = async (req, res) => {
    const { pickup, radiusKm = 2, lat, lng } = req.query;

    if (!pickup && (lat === undefined || lng === undefined)) {
        return res.status(400).json({ message: "Pickup location (or lat & lng) is required" });
    }

    try {
        let nearbyCaptains;

        if (lat !== undefined && lng !== undefined) {
            nearbyCaptains = await mapsService.getNearbyCaptainsByCoords(parseFloat(lat), parseFloat(lng), parseInt(radiusKm) || 2);
        } else {
            nearbyCaptains = await mapsService.getNearbyCaptains(pickup, parseInt(radiusKm) || 2);
        }

        return res.status(200).json({
            message: `Found ${nearbyCaptains.length} captains within ${radiusKm}km`,
            radiusKm: parseInt(radiusKm) || 2,
            pickup,
            captains: nearbyCaptains
        });
    }
    catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

module.exports.debugAllCaptains = async (req, res) => {
    try {
        const captainModel = require('../models/captian');

        const allCaptains = await captainModel.find({}).select('_id fullName email vehicle location socketId status');

        console.log('\n' + '='.repeat(80));
        console.log('🔧 DEBUG: ALL CAPTAINS IN DATABASE');
        console.log('='.repeat(80));

        allCaptains.forEach((captain, idx) => {
            console.log(`\n${idx + 1}. ${captain.fullName?.firstName} ${captain.fullName?.lastName}`);
            console.log(`   Email: ${captain.email}`);
            console.log(`   Status: ${captain.status}`);
            console.log(`   Socket ID: ${captain.socketId || 'NO SOCKET'}`);
            console.log(`   Vehicle: ${captain.vehicle?.vehicleType} | ${captain.vehicle?.plate}`);
            if (captain.location && captain.location.lat && captain.location.lng) {
                console.log(`   ✅ Location: Lat ${captain.location.lat}, Lng ${captain.location.lng}`);
            } else {
                console.log(`   ❌ Location: NOT SET or INCOMPLETE`);
                console.log(`      Full location obj: ${JSON.stringify(captain.location)}`);
            }
        });

        console.log('\n' + '='.repeat(80) + '\n');

        return res.status(200).json({
            total: allCaptains.length,
            captains: allCaptains
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}