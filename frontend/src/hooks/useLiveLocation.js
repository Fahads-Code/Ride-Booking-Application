import { useEffect, useRef, useState } from "react";

export const useLiveLocation = (enabled = true) => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(() =>
    "geolocation" in navigator ? "" : "Geolocation is not supported by this browser",
  );
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    if (!("geolocation" in navigator)) return;

    const handlePosition = (position) => {
      setLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      setError("");
    };

    const handleError = (err) => {
      console.warn("Live location tracking error:", err);
      setError(
        err && err.code === err.PERMISSION_DENIED
          ? "Location permission denied"
          : "Location nahi mil rahi",
      );
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePosition,
      handleError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 },
    );

    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled]);

  return { location, error };
};
