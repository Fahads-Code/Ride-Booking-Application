const rideModel = require('../models/ride');
const mapService = require('../services/maps.service');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

async function getFare(pickupOrData, destination) {
   const pickup = typeof pickupOrData === 'string' ? pickupOrData : pickupOrData?.pickup;
   const finalDestination = typeof pickupOrData === 'string' ? destination : pickupOrData?.destination;

   if (!pickup || !finalDestination) {
      throw new Error("Pickup and destination are required");
   }

   const distanceTime = await mapService.getDistanceTime(pickup, finalDestination);

   console.log("Distance Time Data:", distanceTime);

   // 1. Distance ko Kilometers mein convert karein
   const distanceInKm = distanceTime.distance.value / 1000;

   // 2. Seconds ko Minutes mein convert karein (FIXED)
   const durationInMinutes = distanceTime.duration.value / 60;

   // Pakistan pricing standard (PKR mein)
   const baseFare = {
      motorcycle: 50,
      auto: 70,
      car: 150
   };

   const perKmRate = {
      motorcycle: 20,
      auto: 35,
      car: 55
   };

   const perMinuteRate = {
      motorcycle: 2,
      auto: 3,
      car: 5
   };

   const fare = {
      motorcycle: Math.round(baseFare.motorcycle + (distanceInKm * perKmRate.motorcycle) + (durationInMinutes * perMinuteRate.motorcycle)),
      auto: Math.round(baseFare.auto + (distanceInKm * perKmRate.auto) + (durationInMinutes * perMinuteRate.auto)),
      car: Math.round(baseFare.car + (distanceInKm * perKmRate.car) + (durationInMinutes * perMinuteRate.car))
   };

   return fare;
}

module.exports.getFare = getFare;

function getOtp(num) {
   function generateOtp(num) {
      const otp = crypto.randomInt(Math.pow(10, num - 1), Math.pow(10, num)).toString();
      return otp;
   }

   return generateOtp(num);
}

module.exports.createRide = async ({ user, pickup, destination, vehicleType, pickupLocation }) => {
   if (!user || !pickup || !destination || !vehicleType) {
      throw new Error('All fields are required');
   }
   const fare = await getFare(pickup, destination);
   console.log(fare);

   let resolvedPickupLocation = pickupLocation || null;
   if (!resolvedPickupLocation || !resolvedPickupLocation.lat || !resolvedPickupLocation.lng) {
      try {
         const pickupCoords = await mapService.getAddressCoordinate(pickup);
         resolvedPickupLocation = { lat: pickupCoords.ltd, lng: pickupCoords.lng };
      } catch (err) {
         console.error('Could not geocode pickup:', err.message);
      }
   }

   let destinationLocation = null;
   try {
      const destCoords = await mapService.getAddressCoordinate(destination);
      destinationLocation = { lat: destCoords.ltd, lng: destCoords.lng };
   } catch (err) {
      console.error('Could not geocode destination:', err.message);
   }

   const ride = await rideModel.create({
      user,
      pickup,
      destination,
      pickupLocation: resolvedPickupLocation || undefined,
      destinationLocation: destinationLocation || undefined,
      otp: getOtp(6),
      fare: fare[vehicleType],
      status: 'pending'
   });

   return ride;
};


