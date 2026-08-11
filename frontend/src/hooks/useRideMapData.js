import { useEffect, useState } from "react";
import { geocodeAddress, fetchRoute } from "../utils/geo";

export const useRideMapData = ({
  pickupText = "",
  destinationText = "",
  pickupCoords: initialPickup = null,
  destinationCoords: initialDest = null,
  initialRoute = null,
}) => {
  const [pickupCoords, setPickupCoords] = useState(initialPickup);
  const [destinationCoords, setDestinationCoords] = useState(initialDest);
  const [route, setRoute] = useState(
    initialRoute && initialRoute.length >= 2 ? initialRoute : [],
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const hasCompleteData =
      initialPickup &&
      initialDest &&
      initialPickup.lat != null &&
      initialPickup.lng != null &&
      initialDest.lat != null &&
      initialDest.lng != null;

    if (hasCompleteData) {
      setPickupCoords(initialPickup);
      setDestinationCoords(initialDest);

      const hasInitialRoute = Array.isArray(initialRoute) && initialRoute.length >= 2;

      if (hasInitialRoute) {
        setRoute(initialRoute);
      } else {
        setLoading(true);
        fetchRoute(initialPickup, initialDest).then((coords) => {
          if (!cancelled) {
            setRoute(coords);
            setLoading(false);
          }
        });
      }

      return () => {
        cancelled = true;
      };
    }

    const resolve = async () => {
      setLoading(true);

      let pickup = initialPickup;
      let destination = initialDest;

      if (!pickup && pickupText && pickupText.trim()) {
        pickup = await geocodeAddress(pickupText.trim());
      }
      if (!destination && destinationText && destinationText.trim()) {
        destination = await geocodeAddress(destinationText.trim());
      }

      if (cancelled) return;

      setPickupCoords(pickup);
      setDestinationCoords(destination);

      if (pickup && destination) {
        const routeCoords = await fetchRoute(pickup, destination);
        if (!cancelled) setRoute(routeCoords);
      } else {
        setRoute([]);
      }

      if (!cancelled) setLoading(false);
    };

    resolve();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupText, destinationText, initialPickup, initialDest, initialRoute]);

  return { pickupCoords, destinationCoords, route, loading };
};
