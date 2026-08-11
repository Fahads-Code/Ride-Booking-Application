const { createCaptian, updateCaptianLocation } = require("../services/captian.service");
const { validationResult } = require("express-validator");
const bcrypt = require("bcrypt");
const { generateTokenForCaptian } = require("../utils/generateTokenForCaptian");
const captianModel = require("../models/captian");
const rideModel = require("../models/ride");
const blackListTokensModel = require("../models/blackListTokens");

async function registerCaptian(req, res) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, email, password, vehicle } = req.body;
    let isCaptianAlreadyExists = await captianModel.findOne({ email });

    if (isCaptianAlreadyExists) {
        return res.status(409).json({
            message: "Captian is already exists",
        })
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const captian = await createCaptian(
        fullName.firstName,
        fullName.lastName,
        email,
        hashedPassword,
        vehicle.capacity,
        vehicle.color,
        vehicle.plate,
        vehicle.type
    )

    const token = await generateTokenForCaptian(captian);
    res.status(201).json({ captian, token });
}

async function loginCaptian(req, res) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(401).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const captian = await captianModel.findOne({ email }).select('+password');

    if (!captian) {
        return res.status(401).json({ message: "Something went wrong" });
    }

    const isMatch = await bcrypt.compare(password, captian.password);
    if (!isMatch) {
        return res.status(401).json({ message: "Something went wrong" });
    }

    const token = await generateTokenForCaptian(captian);
    res.cookie("token", token);
    res.status(200).json({ captian, token });
}

async function captianProfile(req, res) {
    res.status(200).json({ captian: req.captian });
}

async function logoutCaptian(req, res) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
    await blackListTokensModel.create({ token });
    res.clearCookie('token');
    res.status(200).json({ message: "Captian logged out successfully!" })
}

async function updateCaptianLocationController(req, res) {
    try {
        const captianId = req.captian._id;
        const { latitude, longitude } = req.body;

        if (typeof latitude !== 'number' || typeof longitude !== 'number') {
            return res.status(400).json({
                message: "Invalid coordinates. Latitude and longitude must be numbers"
            });
        }

        const updatedCaptian = await updateCaptianLocation(captianId, latitude, longitude);

        res.status(200).json({
            message: "Captain location updated successfully",
            captian: updatedCaptian
        });
    } catch (error) {
        res.status(500).json({
            message: error.message || "Failed to update captain location"
        });
    }
}

async function getCaptianEarnings(req, res) {
    try {
        const captianId = req.captian._id;

        const result = await rideModel.aggregate([
            { $match: { captian: captianId, status: 'completed' } },
            {
                $group: {
                    _id: null,
                    totalEarnings: { $sum: '$fare' },
                    totalRides: { $sum: 1 },
                }
            }
        ]);

        const data = result[0] || { totalEarnings: 0, totalRides: 0 };

        res.status(200).json({
            totalEarnings: data.totalEarnings || 0,
            totalRides: data.totalRides || 0,
        });
    } catch (error) {
        res.status(500).json({
            message: error.message || "Failed to fetch captain earnings"
        });
    }
}

async function getCaptianLocation(req, res) {
    try {
        const captian = req.captian;
        const location = captian?.location || {};

        if (!location.lat || !location.lng) {
            return res.status(404).json({
                message: "Location not available for this captain"
            });
        }

        res.status(200).json({
            message: "Captain location retrieved successfully",
            captianId: captian._id,
            location: {
                latitude: location.lat,
                longitude: location.lng
            }
        });
    } catch (error) {
        res.status(500).json({
            message: error.message || "Failed to retrieve captain location"
        });
    }
}

module.exports = {
    registerCaptian,
    loginCaptian,
    captianProfile,
    logoutCaptian,
    updateCaptianLocationController,
    getCaptianLocation,
    getCaptianEarnings
};