const axios = require('axios');
const rideModels = require('../models/ride.js');
const captainModel = require('../models/captian');

const AXIOS_HEADERS = {
    headers: { 'User-Agent': 'UberCloneAppDev/1.0 (fahadmehmood.dev@gmail.com)' }
};

// Haversine formula to calculate distance between two coordinates (in km)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

const getAddressCoordinate = async (address) => {
    try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
        const response = await axios.get(url, AXIOS_HEADERS);

        if (response.data && response.data.length > 0) {
            const location = response.data[0];
            return {
                ltd: parseFloat(location.lat),
                lng: parseFloat(location.lon)
            };
        } else {
            throw new Error(`Location not found for: ${address}`);
        }
    } catch (error) {
        console.error("OSM Geocoding Error:", error.message);
        throw error;
    }
};

module.exports.getAddressCoordinate = getAddressCoordinate;
module.exports.calculateDistance = calculateDistance;

module.exports.getAddressFromCoordinates = async (lat, lng) => {
    if (lat == null || lng == null) {
        throw new Error("Valid lat and lng are required");
    }
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1&accept-language=en`;
    try {
        const response = await axios.get(url, AXIOS_HEADERS);
        if (response.data && response.data.display_name) {
            return response.data.display_name;
        }
        throw new Error("Address not found for these coordinates");
    } catch (error) {
        console.error("OSM Reverse Geocoding Error:", error.message);
        throw error;
    }
};

// FIXED: Parameters standardized to pickup & destination
module.exports.getDistanceTime = async (pickup, destination) => {
    if (!pickup || !destination) {
        throw new Error("Pickup and destination are required");
    }

    try {
        const originCoords = await getAddressCoordinate(pickup);
        const destCoords = await getAddressCoordinate(destination);

        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.ltd};${destCoords.lng},${destCoords.ltd}?overview=false`;

        const response = await axios.get(osrmUrl);

        if (response.data && response.data.routes && response.data.routes.length > 0) {
            const route = response.data.routes[0];

            return {
                distance: {
                    text: `${(route.distance / 1000).toFixed(1)} km`,
                    value: route.distance // in meters
                },
                duration: {
                    text: `${Math.round(route.duration / 60)} mins`,
                    value: route.duration // in seconds
                },
                status: "OK"
            };
        } else {
            throw new Error("No route found between these locations");
        }

    } catch (err) {
        console.error("Get Distance & Time Logic Error:", err.message);
        throw err;
    }
};

module.exports.getAutoCompleteSuggestions = async (input) => {
    if (!input) {
        throw new Error("Query is required");
    }

    const viewbox = "66.7,25.15,67.4,24.7"; // left, top, right, bottom for Karachi
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input)}&format=json&addressdetails=1&limit=5&accept-language=en&countrycodes=pk&viewbox=${viewbox}&bounded=1`;

    try {
        const response = await axios.get(url, AXIOS_HEADERS);

        if (Array.isArray(response.data)) {
            return response.data.map(place => ({
                description: place.display_name,
                place_id: place.place_id,
                lat: place.lat,
                lon: place.lon
            }));
        } else {
            return [];
        }
    } catch (err) {
        console.error("Auto-complete Suggestions Error:", err.message);
        throw err;
    }
};

// Core logic: find active captains near given coordinates
async function findNearbyCaptainsByCoords(lat, lng, radiusKm = 2) {
    // Get ALL active captains (with or without location)
    const allActiveCaptains = await captainModel.find({
        status: 'active'
    }).select('_id fullName email vehicle location socketId status');

    console.log(`📊 Total active captains in system: ${allActiveCaptains.length}`);

    // Log each captain's location status
    if (allActiveCaptains.length > 0) {
        console.log('\n📋 CAPTAIN LOCATION STATUS:');
        allActiveCaptains.forEach((captain, idx) => {
            const hasLocation = captain.location && captain.location.lat && captain.location.lng;
            const locStr = hasLocation ? `✅ (${captain.location.lat}, ${captain.location.lng})` : '❌ NO LOCATION';
            console.log(`   ${idx + 1}. ${captain.fullName?.firstName} ${captain.fullName?.lastName} - ${locStr}`);
        });
        console.log();
    }

    // Filter captains that have location
    const captainsWithLocation = allActiveCaptains.filter(captain =>
        captain.location &&
        captain.location.lat &&
        captain.location.lng
    );

    console.log(`✅ Captains with valid location: ${captainsWithLocation.length}`);

    // Filter captains within radius using Haversine distance
    const nearbyCaptains = captainsWithLocation
        .map(captain => {
            const distance = calculateDistance(
                lat,
                lng,
                captain.location.lat,
                captain.location.lng
            );

            return {
                ...captain.toObject(),
                distance: parseFloat(distance.toFixed(2))
            };
        })
        .filter(captain => captain.distance <= radiusKm)
        .sort((a, b) => a.distance - b.distance);

    console.log(`🎯 Captains found within ${radiusKm}km: ${nearbyCaptains.length}\n`);

    return nearbyCaptains;
}

// Get nearby captains by pickup ADDRESS (geocoded)
module.exports.getNearbyCaptains = async (pickupAddress, radiusKm = 2) => {
    try {
        console.log(`\n🔍 Searching for captains near: ${pickupAddress} (within ${radiusKm}km)`);

        // Get coordinates of pickup location
        const pickupCoords = await getAddressCoordinate(pickupAddress);
        console.log(`📍 Pickup Coordinates: Lat ${pickupCoords.ltd}, Lng ${pickupCoords.lng}`);

        return await findNearbyCaptainsByCoords(pickupCoords.ltd, pickupCoords.lng, radiusKm);
    } catch (error) {
        console.error("Get Nearby Captains Error:", error.message);
        throw error;
    }
};

// Get nearby captains by user's GPS COORDINATES (no geocoding needed)
module.exports.getNearbyCaptainsByCoords = async (lat, lng, radiusKm = 2) => {
    try {
        if (typeof lat !== 'number' || typeof lng !== 'number') {
            throw new Error("Valid lat/lng are required");
        }

        console.log(`\n🔍 Searching for captains near user GPS (Lat ${lat}, Lng ${lng}) within ${radiusKm}km`);

        return await findNearbyCaptainsByCoords(lat, lng, radiusKm);
    } catch (error) {
        console.error("Get Nearby Captains By Coords Error:", error.message);
        throw error;
    }
};

