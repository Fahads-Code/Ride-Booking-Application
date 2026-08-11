const socketConnections = new Map();
const socketMeta = new Map();
let socketServer = null;
const userModel = require('./models/user');
const captianModel = require('./models/captian');
const rideModel = require('./models/ride');
const mapsService = require('./services/maps.service');

function initializeSocket(server) {
    if (socketServer) {
        return socketServer;
    }

    try {
        const { Server } = require("socket.io");

        socketServer = new Server(server, {
            cors: {
                origin: "*",
            },
        });

        socketServer.on("connection", (socket) => {
            console.log(`Client connected: ${socket.id}`);
            socketConnections.set(socket.id, socket);
            socketMeta.set(socket.id, { socketId: socket.id, userId: null, userType: null });

            socket.on('join', async (data) => {
                const { userId, userType } = data || {};
                if (!userId || !userType) {
                    return;
                }

                if (userType === 'user') {
                    await userModel.findByIdAndUpdate(userId, { socketId: socket.id }, { returnDocument: 'after' });
                    socket.join(`user:${userId}`);
                }
                else if (userType === 'captain') {
                    await captianModel.findByIdAndUpdate(userId, { socketId: socket.id, status: 'active' }, { returnDocument: 'after' });
                    socket.join(`captain:${userId}`);
                }

                const existingMeta = socketMeta.get(socket.id) || {};
                socketMeta.set(socket.id, {
                    ...existingMeta,
                    userId,
                    userType,
                });

                console.log(`Socket join: ${socket.id} userType=${userType} userId=${userId}`);

                if (userType === 'captain') {
                    const pendingRides = await rideModel.find({ status: 'pending' }).populate('user', 'fullName');
                    if (pendingRides.length > 0) {
                        console.log(`Sending ${pendingRides.length} pending ride(s) to captain ${userId}`);
                        const captain = await captianModel.findById(userId);
                        const captainCoords = captain?.location?.lat && captain?.location?.lng
                            ? { lat: captain.location.lat, lng: captain.location.lng }
                            : null;

                        for (const ride of pendingRides) {
                            const captainIgnored = Array.isArray(ride.ignoredBy)
                                ? ride.ignoredBy.map((id) => String(id)).includes(String(userId))
                                : false;

                            if (captainIgnored) {
                                continue; // skip rides this captain already ignored
                            }

                            let captainDistance = null;
                            let pickupLocation = null;
                            if (captainCoords) {
                                try {
                                    const pickupCoords = await mapsService.getAddressCoordinate(ride.pickup);
                                    pickupLocation = { lat: pickupCoords.ltd, lng: pickupCoords.lng };
                                    captainDistance = parseFloat(mapsService.calculateDistance(
                                        captainCoords.lat,
                                        captainCoords.lng,
                                        pickupCoords.ltd,
                                        pickupCoords.lng,
                                    ).toFixed(2));
                                } catch (error) {
                                    console.error(`Could not compute distance for ride ${ride._id}:`, error.message);
                                }
                            }

                            socket.emit('newRideRequest', {
                                _id: ride._id,
                                userId: ride.user?._id || ride.user,
                                userName: ride.user?.fullName ? `${ride.user.fullName.firstName || ''} ${ride.user.fullName.lastName || ''}`.trim() : 'Passenger',
                                pickup: ride.pickup,
                                destination: ride.destination,
                                fare: ride.fare,
                                vehicleType: ride.vehicleType,
                                status: ride.status,
                                captainDistance,
                                pickupLocation,
                                destinationLocation: ride.destinationLocation || null,
                            });
                        }
                    }
                }
            });

            socket.on('ignoreRide', async (data) => {
                const { rideId, captainId } = data || {};
                if (!rideId) return;

                try {
                    const meta = socketMeta.get(socket.id) || {};
                    const captain = captainId || meta.userId;
                    if (!captain) {
                        return;
                    }

                    const ride = await rideModel.findByIdAndUpdate(
                        rideId,
                        {
                            status: 'cancelled',
                            $addToSet: { ignoredBy: captain },
                        },
                        { new: true },
                    );

                    if (!ride) {
                        return;
                    }

                    await emitToUser(ride.user, 'rideIgnored', {
                        rideId: ride._id,
                    });
                    console.log(`Captain ${captain} ignored and cancelled ride ${rideId} on socket ${socket.id}`);
                } catch (error) {
                    console.error('ignoreRide handler failed', error);
                }
            });

            socket.on("acceptRide", async (data) => {
                const { rideId, captainId } = data || {};

                if (!rideId || !captainId) {
                    return;
                }

                try {
                    const ride = await rideModel.findByIdAndUpdate(
                        rideId,
                        { status: 'accepted', captian: captainId },
                        { new: true }
                    ).select('+otp');

                    if (!ride) {
                        return;
                    }

                    const captain = await captianModel.findById(captainId);

                    const captainInfo = captain ? {
                        _id: captain._id,
                        fullName: captain.fullName,
                        vehicle: captain.vehicle,
                        status: captain.status,
                    } : null;

                    const acceptedPayload = {
                        rideId: ride._id,
                        status: ride.status,
                        captainId,
                        captain: captainInfo,
                        pickup: ride.pickup,
                        destination: ride.destination,
                        fare: ride.fare,
                        otp: ride.otp,
                        pickupLocation: ride.pickupLocation || null,
                        destinationLocation: ride.destinationLocation || null,
                    };

                    await emitToUser(ride.user, 'rideAccepted', acceptedPayload);

                    await emitToCaptain(captainId, 'rideAcceptedCaptain', {
                        rideId: ride._id,
                        status: ride.status,
                        pickup: ride.pickup,
                        destination: ride.destination,
                        fare: ride.fare,
                        pickupLocation: ride.pickupLocation || null,
                        destinationLocation: ride.destinationLocation || null,
                    });
                } catch (error) {
                    console.error('acceptRide failed', error);
                }
            });

            socket.on('startRide', async (data) => {
                const { rideId, captainId, otp } = data || {};
                if (!rideId || !captainId || !otp) {
                    return socket.emit('startRideError', { message: 'Missing ride or OTP details' });
                }

                try {
                    const ride = await rideModel.findById(rideId).select('+otp');

                    if (!ride) {
                        return socket.emit('startRideError', { message: 'Ride not found' });
                    }

                    if (String(ride.captian) !== String(captainId)) {
                        return socket.emit('startRideError', { message: 'You are not assigned to this ride' });
                    }

                    if (ride.status !== 'accepted') {
                        return socket.emit('startRideError', { message: `Ride cannot be started (status: ${ride.status})` });
                    }

                    if (String(ride.otp) !== String(otp).trim()) {
                        return socket.emit('startRideError', { message: 'Invalid OTP. Ask the rider for the correct OTP.' });
                    }

                    const updatedRide = await rideModel.findByIdAndUpdate(
                        rideId,
                        { status: 'ongoing' },
                        { new: true },
                    );

                    const startedPayload = {
                        rideId: ride._id,
                        status: 'ongoing',
                        pickup: ride.pickup,
                        destination: ride.destination,
                        fare: ride.fare,
                        pickupLocation: ride.pickupLocation || null,
                    };

                    await emitToUser(ride.user, 'rideStarted', startedPayload);

                    socket.emit('rideStarted', { ...startedPayload, captainId, otp: ride.otp });
                    console.log(`Ride ${rideId} started by captain ${captainId} with correct OTP`);
                } catch (error) {
                    console.error('startRide failed', error);
                    socket.emit('startRideError', { message: 'Failed to start the ride' });
                }
            });

            socket.on('finishRide', async (data) => {
                const { rideId } = data || {};
                if (!rideId) return;

                try {
                    const ride = await rideModel.findByIdAndUpdate(
                        rideId,
                        { status: 'completed' },
                        { new: true }
                    );

                    if (!ride) {
                        return;
                    }

                    const finishedPayload = {
                        rideId: ride._id,
                        status: ride.status,
                        pickup: ride.pickup,
                        destination: ride.destination,
                        fare: ride.fare,
                        pickupLocation: ride.pickupLocation || null,
                    };

                    await emitToUser(ride.user, 'rideFinished', finishedPayload);

                    await emitToCaptain(ride.captian, 'rideFinishedCaptain', finishedPayload);

                    console.log(`Ride ${rideId} finished. Status: ${ride.status}`);
                } catch (error) {
                    console.error('finishRide handler failed', error);
                }
            });

            socket.on('update-location-captain', async (data) => {
                const { userId, location } = data || {};
                if (!userId || !location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
                    return socket.emit('error', { message: 'Invalid captain location payload' });
                }

                try {
                    const updatedCaptain = await captianModel.findByIdAndUpdate(userId, {
                        'location.lat': location.lat,
                        'location.lng': location.lng,
                    }, { returnDocument: 'after' });

                    console.log(`\n📍 CAPTAIN LOCATION UPDATED`);
                    console.log(`   Captain: ${updatedCaptain?.fullName?.firstName} ${updatedCaptain?.fullName?.lastName}`);
                    console.log(`   New Location: Lat ${location.lat}, Lng ${location.lng}`);
                    console.log(`   Saved in DB: ${updatedCaptain?.location?.lat}, ${updatedCaptain?.location?.lng}`);
                    console.log(`   Socket ID: ${socket.id}\n`);

                    const ride = await rideModel.findOne({
                        captian: userId,
                        status: { $in: ['accepted', 'ongoing'] },
                    }).populate('user', 'socketId');

                    const riderId = ride?.user?._id || ride?.user;
                    if (riderId) {
                        socketServer.to(`user:${String(riderId)}`).emit('captainLocationUpdate', {
                            rideId: ride._id,
                            location,
                            captainId: userId,
                        });
                    }
                } catch (error) {
                    console.error('update-location-captain failed', error);
                }
            });

            socket.on("disconnect", async () => {
                socketConnections.delete(socket.id);
                socketMeta.delete(socket.id);

                try {
                    await userModel.findOneAndUpdate({ socketId: socket.id }, { socketId: null });
                    await captianModel.findOneAndUpdate({ socketId: socket.id }, { socketId: null, status: 'inactive' });
                } catch (error) {
                    console.error('Socket disconnect cleanup failed', error);
                }
            });
        });

        return socketServer;
    } catch (error) {
        console.warn("Socket.IO is not available. Socket initialization skipped.", error.message);
        return null;
    }
}

function sendMessageToSocketId(socketId, eventName, data) {
    const socket = socketConnections.get(socketId);

    if (!socket) {
        return false;
    }

    socket.emit(eventName, data);
    return true;
}

async function emitToUser(userId, eventName, data) {
    if (!userId) {
        return;
    }

    const user = await userModel.findById(userId);
    if (user?.socketId && sendMessageToSocketId(user.socketId, eventName, data)) {
        return;
    }

    socketServer.to(`user:${String(userId)}`).emit(eventName, data);
}

async function emitToCaptain(captainId, eventName, data) {
    if (!captainId) {
        return;
    }

    const captain = await captianModel.findById(captainId);
    if (captain?.socketId && sendMessageToSocketId(captain.socketId, eventName, data)) {
        return;
    }

    socketServer.to(`captain:${String(captainId)}`).emit(eventName, data);
}

async function emitRideRequestToCaptains(rideData) {
    let sent = 0;
    const pickupCoords = (rideData.pickupLocation && typeof rideData.pickupLocation.lat === 'number' && typeof rideData.pickupLocation.lng === 'number')
        ? { lat: rideData.pickupLocation.lat, lng: rideData.pickupLocation.lng }
        : null;

    const targets = [];
    socketMeta.forEach((meta, socketId) => {
        if (meta.userType !== 'captain') {
            return;
        }

        const socket = socketConnections.get(socketId);
        if (socket) {
            const ignoredByCaptains = Array.isArray(rideData.ignoredBy)
                ? rideData.ignoredBy.map((id) => String(id))
                : [];

            if (ignoredByCaptains.includes(String(meta.userId))) {
                return; // skip this captain if they have already ignored the ride
            }

            targets.push({ socket, captainId: meta.userId });
        }
    });

    for (const { socket, captainId } of targets) {
        let captainDistance = null;

        if (pickupCoords) {
            try {
                const captain = await captianModel.findById(captainId);
                if (captain?.location?.lat && captain?.location?.lng) {
                    captainDistance = parseFloat(mapsService.calculateDistance(
                        captain.location.lat,
                        captain.location.lng,
                        pickupCoords.lat,
                        pickupCoords.lng,
                    ).toFixed(2));
                }
            } catch (error) {
                console.error(`Could not compute distance for captain ${captainId}:`, error.message);
            }
        }

        socket.emit('newRideRequest', { ...rideData, captainDistance, pickupLocation: pickupCoords });
        sent += 1;
    }

    console.log(`emitRideRequestToCaptains: sent ride ${rideData._id} to ${sent} captain socket(s)`);
}

async function emitRideRequestToNearbyCaptains(rideData, pickupLocation, radiusKm = 2, pickupCoords) {
    try {
        const hasPickupCoords = pickupCoords && typeof pickupCoords.lat === 'number' && typeof pickupCoords.lng === 'number';

        // 1. Gather ALL online captains (connected sockets registered via 'join')
        const onlineCaptainSockets = [];
        const onlineCaptainIds = new Set();
        socketMeta.forEach((meta, socketId) => {
            if (meta.userType === 'captain' && meta.userId) {
                const socket = socketConnections.get(socketId);
                if (socket) {
                    onlineCaptainIds.add(String(meta.userId));
                    onlineCaptainSockets.push({ socketId, socket, captainId: meta.userId });
                }
            }
        });

        console.log('\n' + '='.repeat(80));
        console.log('🚕 RIDE REQUEST CREATED');
        console.log('='.repeat(80));
        console.log(`📍 Pickup Location: ${pickupLocation}`);
        console.log(`🎯 Search Radius: ${radiusKm} km`);
        console.log(`📡 Source: ${hasPickupCoords ? 'USER GPS COORDS' : 'GEOCODED ADDRESS'}`);
        console.log(`🟢 Online Captains (connected): ${onlineCaptainIds.size}`);

        if (onlineCaptainIds.size === 0) {
            console.log('⚠️  No online captains found. Nobody to send the request to.');
            console.log('='.repeat(80) + '\n');
            return [];
        }

        // 2. Load captain details and compute distance (when possible)
        const captainDocs = await captianModel.find({ _id: { $in: [...onlineCaptainIds] } });

        const captainDetails = captainDocs.map((captain) => {
            let distance = null;
            if (hasPickupCoords && captain.location && captain.location.lat && captain.location.lng) {
                distance = parseFloat(mapsService.calculateDistance(
                    pickupCoords.lat,
                    pickupCoords.lng,
                    captain.location.lat,
                    captain.location.lng,
                ).toFixed(2));
            }
            return { ...captain.toObject(), distance };
        });

        // 3. Prioritize online captains within radius, but still include everyone online
        const withinRadius = captainDetails
            .filter((c) => c.distance !== null && c.distance <= radiusKm)
            .sort((a, b) => a.distance - b.distance);
        const rest = captainDetails.filter((c) => !(c.distance !== null && c.distance <= radiusKm));
        const sendList = [...withinRadius, ...rest];

        console.log(`🎯 Within ${radiusKm}km: ${withinRadius.length} | Online outside radius / no location: ${rest.length}`);

        // 4. Build captainId -> socket map
        const captainSocketMap = new Map(onlineCaptainSockets.map((s) => [String(s.captainId), s.socket]));

        // 5. Send the ride request to every online captain
        const ignoredByCaptains = Array.isArray(rideData.ignoredBy)
            ? rideData.ignoredBy.map((id) => String(id))
            : [];

        const sentCaptains = [];
        const rejectedCaptains = [];

        for (const captain of sendList) {
            const name = `${captain.fullName?.firstName || 'Unknown'} ${captain.fullName?.lastName || ''}`;
            const vehicleType = captain.vehicle?.vehicleType || 'N/A';
            const plate = captain.vehicle?.plate || 'N/A';

            if (ignoredByCaptains.includes(String(captain._id))) {
                rejectedCaptains.push({ name, reason: 'Already ignored this ride' });
                continue;
            }

            const socket = captainSocketMap.get(String(captain._id));
            if (socket) {
                socket.emit('newRideRequest', {
                    ...rideData,
                    captainDistance: captain.distance,
                });
                sentCaptains.push({ name, vehicleType, plate, distance: captain.distance });
                console.log(`   ➤ Sent to: ${name} | ${vehicleType} | ${plate} | ${captain.distance === null ? 'distance unknown' : captain.distance + 'km'}`);
            } else {
                rejectedCaptains.push({ name, reason: 'Socket not found' });
            }
        }

        console.log('\n' + '-'.repeat(80));
        console.log(`✅ REQUEST SENT TO: ${sentCaptains.length} online captain(s)`);
        if (rejectedCaptains.length > 0) {
            console.log(`❌ NOT SENT TO: ${rejectedCaptains.length}`);
            rejectedCaptains.forEach((c) => console.log(`   ${c.name} - ${c.reason}`));
        }
        console.log('='.repeat(80) + '\n');

        return sendList;
    } catch (error) {
        console.error('emitRideRequestToNearbyCaptains failed:', error.message);
        emitRideRequestToCaptains(rideData);
        return [];
    }
}

module.exports = {
    initializeSocket,
    sendMessageToSocketId,
    emitRideRequestToCaptains,
    emitRideRequestToNearbyCaptains,
};

