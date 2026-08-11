const captianModel = require("../models/captian");

async function createCaptian(firstName, lastName, email, password, capacity, color, plate, vehicleType) {
    if (!firstName || !email || !password || !color || !plate || !capacity || !vehicleType) {
        throw new Error("All fields are required");
    }
    const captian = await captianModel.create({
        fullName: {
            firstName,
            lastName,
        },
        email,
        password,
        vehicle: {
            color,
            plate,
            capacity,
            vehicleType
        }
    });
    return captian;
}

async function updateCaptianLocation(captianId, latitude, longitude) {
    if (!captianId || typeof latitude !== 'number' || typeof longitude !== 'number') {
        throw new Error("Invalid captain ID or location coordinates");
    }

    const updatedCaptian = await captianModel.findByIdAndUpdate(
        captianId,
        {
            'location.lat': latitude,
            'location.lng': longitude,
        },
        { new: true, runValidators: true }
    );

    if (!updatedCaptian) {
        throw new Error("Captain not found");
    }

    return updatedCaptian;
}

module.exports = {
    createCaptian,
    updateCaptianLocation
};