import { useLocation } from "react-router-dom";
import { useState, useCallback, useContext, useRef, useMemo } from "react";
import FinishRide from "../components/FinishRide";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SocketDataContext } from "../context/SocketContext";
import LeafletMap from "../components/LeafletMap";
import { useLiveLocation } from "../hooks/useLiveLocation";
import { useLocationTracking } from "../hooks/useLocationTracking";
import { useRideMapData } from "../hooks/useRideMapData";

const CaptianRiding = (props) => {
  const [finishRidePanal, setFinishRidePanal] = useState(false);
  const finishRidePanalRef = useRef(null);
  const { sendMessage } = useContext(SocketDataContext);
  const location = useLocation();
  const ride = location.state?.ride || null;

  const { location: liveLocation } = useLiveLocation(true);

  const { pickupCoords, destinationCoords, route } = useRideMapData({
    pickupText: ride?.pickup,
    destinationText: ride?.destination,
    pickupCoords: ride?.pickupLocation,
    destinationCoords: ride?.destinationLocation,
  });

  const getCaptainIdFromToken = (token) => {
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload._id || payload.id || payload.userId || null;
    } catch (error) {
      return null;
    }
  };

  const captainId = getCaptainIdFromToken(localStorage.getItem("token"));
  const [locationStatus, setLocationStatus] = useState(
    () =>
      !captainId
        ? "Captain not authenticated."
        : !("geolocation" in navigator)
          ? "Browser geolocation not supported."
          : "Waiting for location...",
  );

  const handleLocationUpdate = useCallback((location) => {
    setLocationStatus(
      `Live location shared: ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`,
    );
  }, []);

  // Continuous live tracking (watchPosition) that broadcasts to the rider's map
  useLocationTracking(captainId, !!captainId, handleLocationUpdate);

  const mapMarkers = useMemo(() => {
    const markers = [];
    if (pickupCoords) {
      markers.push({
        lat: pickupCoords.lat,
        lng: pickupCoords.lng,
        label: "Pickup",
        color: "green",
      });
    }
    if (destinationCoords) {
      markers.push({
        lat: destinationCoords.lat,
        lng: destinationCoords.lng,
        label: "Destination",
        color: "red",
      });
    }
    return markers;
  }, [pickupCoords, destinationCoords]);

  useGSAP(() => {
    if (finishRidePanal) {
      gsap.to(finishRidePanalRef.current, {
        y: "0%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(finishRidePanalRef.current, {
        y: "100%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [finishRidePanal]);

  return (
    <>
      <div className="h-screen">
        {/* <div className="fixed p-3 top-0 z-[1000]">
          <img className="w-20 fixed top-5" src={uberLogo} alt="" />
          <Link
            to="/captianHome"
            className="fixed right-2 top-2 h-10 w-10 bg-white flex items-center justify-center rounded-full"
          >
            <i className="text-lg font-medium ri-logout-box-r-line"></i>
          </Link>
        </div> */}
        <div className="h-[80%] [@media(max-width:400px)]:h-[72%] relative z-0">
          <LeafletMap
            markers={mapMarkers}
            route={route}
            center={liveLocation}
            liveLocation={liveLocation}
            className="h-full w-full"
          />
        </div>
        <div
          className="p-6 h-[20%] flex relative justify-between items-center gap-2 [@media(max-width:400px)]:h-[28%] bg-yellow-400"
        >
          <div>
            <h4 className="text-xl font-semibold">Live Location Sharing</h4>
            <p className="text-sm text-gray-700">{locationStatus}</p>
            {ride?.userName && (
              <p className="text-sm text-gray-700 mt-1">
                Passenger: <span className="font-medium capitalize">{ride.userName}</span>
              </p>
            )}
          </div>
          <button
            onClick={function () {
              setFinishRidePanal(true);
            }}
            className="rounded-lg bg-green-700 py-3 px-10 text-white font-semibold">
            Complete Ride
          </button>
        </div>
        <div
          ref={finishRidePanalRef}
          className="fixed translate-y-full w-full z-10 bottom-0 px-3 bg-white"
        >
          <FinishRide
            setFinishRidePanal={setFinishRidePanal}
            ride={ride}
            sendMessage={sendMessage}
          />
        </div>
      </div>
    </>
  );
};

export default CaptianRiding;
