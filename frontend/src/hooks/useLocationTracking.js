import { useEffect, useRef, useContext } from "react";
import { SocketDataContext } from "../context/SocketContext";

export const useLocationTracking = (captainId, enabled = true, onLocation = null) => {
    const { sendMessage } = useContext(SocketDataContext);
    const watchIdRef = useRef(null);
    const lastLocationRef = useRef(null);
    const lastSentAtRef = useRef(0);

    useEffect(() => {
        if (!enabled || !captainId) return;

        const handlePosition = (position) => {
            const { latitude, longitude } = position.coords;
            const location = {
                lat: latitude,
                lng: longitude
            };

            lastLocationRef.current = location;
            onLocation?.(location);

            // Throttle socket sends so live tracking stays smooth without flooding
            const now = Date.now();
            if (now - lastSentAtRef.current >= 5000) {
                lastSentAtRef.current = now;
                sendMessage("update-location-captain", {
                    userId: captainId,
                    location
                });
                console.log(`Location updated: ${latitude}, ${longitude}`);
            }
        };

        const handleError = (error) => {
            console.error("Location tracking error:", error);
        };

        if ("geolocation" in navigator) {
            // Continuous watch for smooth live tracking
            watchIdRef.current = navigator.geolocation.watchPosition(
                handlePosition,
                handleError,
                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 2000
                }
            );

            // Send an immediate initial fix
            navigator.geolocation.getCurrentPosition(
                handlePosition,
                handleError,
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        } else {
            console.error("Geolocation is not supported by this browser");
        }

        // Cleanup
        return () => {
            if (watchIdRef.current) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
            lastLocationRef.current = null;
        };
    }, [captainId, enabled, sendMessage, onLocation]);

    return { lastLocationRef };
};
