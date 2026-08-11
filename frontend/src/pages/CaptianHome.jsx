import CaptianDetails from "../components/CaptianDetails";
import RidePopup from "../components/RidePopup";
import { useContext, useEffect, useMemo, useState } from "react";
import ConfirmRidePopup from "../components/ConfirmRidePopup";
import { SocketDataContext } from "../context/SocketContext";
import { useLocationTracking } from "../hooks/useLocationTracking";
import { useLiveLocation } from "../hooks/useLiveLocation";
import LeafletMap from "../components/LeafletMap";

const CaptianHome = () => {
  const [ridePopup, setRidePopup] = useState(false);
  const [confirmRidePopup, setConfirmRidePopup] = useState(false);
  const [activeRide, setActiveRide] = useState(null);
  const [captainLocation, setCaptainLocation] = useState(null);
  const { sendMessage, receiveMessage } = useContext(SocketDataContext);
  const { location: liveLocation } = useLiveLocation(true);

  const getCaptainIdFromToken = (token) => {
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload._id || payload.id || payload.userId || null;
    } catch (error) {
      return null;
    }
  };

  const token = localStorage.getItem("token");
  const captainId = getCaptainIdFromToken(token);

  // Start tracking captain location every 10 seconds
  useLocationTracking(captainId, true, setCaptainLocation);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const captainId = getCaptainIdFromToken(token);

    if (captainId) {
      sendMessage("join", { userId: captainId, userType: "captain" });
    }
  }, [sendMessage]);

  useEffect(() => {
    const cleanup = receiveMessage("newRideRequest", (data) => {
      setActiveRide(data);
      setRidePopup(true);
      setConfirmRidePopup(false);
    });

    return cleanup;
  }, [receiveMessage]);

  const handleAcceptRide = () => {
    if (!activeRide) return;

    const token = localStorage.getItem("token");
    const captainId = getCaptainIdFromToken(token);

    sendMessage("acceptRide", {
      rideId: activeRide._id,
      captainId,
    });

    setRidePopup(false);
    setConfirmRidePopup(true);
  };

  const mapMarkers = useMemo(() => {
    const markers = [];
    const pickup = activeRide?.pickupLocation;
    if (pickup && pickup.lat != null && pickup.lng != null) {
      markers.push({
        lat: pickup.lat,
        lng: pickup.lng,
        label: "Pickup",
        color: "green",
      });
    }
    return markers;
  }, [activeRide]);

  return (
    <>
      <div className="h-screen">
        <div className="h-[65%] [@media(max-width:400px)]:h-[60%] relative z-0">
          <LeafletMap
            markers={mapMarkers}
            center={liveLocation}
            liveLocation={liveLocation}
            follow
            className="h-full w-full"
          />
        </div>
        <div className="p-4 flex h-[35%] flex-col gap-6 [@media(max-width:400px)]:gap-4 [@media(max-width:400px)]:h-[40%]">
          <CaptianDetails />
        </div>
        {activeRide && (
          <div
            className={`fixed w-full z-10 bottom-0 px-3 py-7 bg-white transition-transform duration-500 ${
              ridePopup ? "translate-y-0" : "translate-y-full"
            }`}
          >
            <RidePopup
              rideData={activeRide}
              setRidePopup={setRidePopup}
              setConfirmRidePopup={setConfirmRidePopup}
              onAccept={handleAcceptRide}
              sendMessage={sendMessage}
              captainId={captainId}
              captainLocation={captainLocation}
            />
          </div>
        )}
        {activeRide && (
          <div
            className={`fixed w-full z-10 bottom-0 px-3 bg-white overflow-y-auto max-h-screen transition-transform duration-500 ${
              confirmRidePopup ? "translate-y-0" : "translate-y-full"
            }`}
          >
            {confirmRidePopup && (
              <ConfirmRidePopup
                rideData={activeRide}
                setConfirmRidePopup={setConfirmRidePopup}
                setRidePopup={setRidePopup}
                captainLocation={captainLocation}
                sendMessage={sendMessage}
                captainId={captainId}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default CaptianHome;

