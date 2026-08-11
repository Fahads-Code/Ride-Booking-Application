import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SocketDataContext } from "../context/SocketContext";
import { truncateTwoLines } from "../utils/helpers";
import LeafletMap from "../components/LeafletMap";
import { useLiveLocation } from "../hooks/useLiveLocation";
import { useRideMapData } from "../hooks/useRideMapData";

const Riding = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { receiveMessage } = useContext(SocketDataContext);
  const [captainLocation, setCaptainLocation] = useState(
    location.state?.captainLocation || null,
  );

  const { captain, ride, pickupCoords: statePickup, destinationCoords: stateDest, route: stateRoute } =
    location.state || {};

  const captainName = captain?.fullName
    ? `${captain.fullName.firstName || ''} ${captain.fullName.lastName || ''}`.trim()
    : 'Captain';
  const vehicle = captain?.vehicle || {};
  const vehicleLabel = [vehicle.vehicleType, vehicle.color].filter(Boolean).join(' · ');
  const plate = vehicle.plate || '---';
  const pickup = ride?.pickup || 'Pickup';
  const destination = ride?.destination || 'Destination';
  const fare = ride?.fare ?? '—';
  const otp = ride?.otp || '—';

  const { location: userLocation } = useLiveLocation(true);

  const { pickupCoords, destinationCoords, route } = useRideMapData({
    pickupText: pickup,
    destinationText: destination,
    pickupCoords: statePickup,
    destinationCoords: stateDest,
    initialRoute: stateRoute,
  });

  useEffect(() => {
    const cleanupLoc = receiveMessage("captainLocationUpdate", (data) => {
      console.log("captainLocationUpdate received:", data);
      if (data?.location) {
        setCaptainLocation(data.location);
      }
    });

    const cleanup = receiveMessage("rideFinished", (data) => {
      console.log("Ride finished", data);
      navigate("/ride-finished", {
        state: {
          captain,
          ride: {
            pickup: data?.pickup,
            destination: data?.destination,
            fare: data?.fare,
          },
          pickupCoords,
          destinationCoords,
        },
      });
    });

    return () => {
      cleanupLoc();
      cleanup();
    };
  }, [receiveMessage, captain, navigate, pickupCoords, destinationCoords]);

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

  const captainMarkers = captainLocation
    ? [
        {
          lat: captainLocation.lat,
          lng: captainLocation.lng,
          label: "Captain",
        },
      ]
    : [];

  const bottomSheetPadding = useMemo(
    () => Math.round((typeof window !== "undefined" ? window.innerHeight : 700) * 0.52),
    [],
  );

  return (
    <>
      <div className="h-[100dvh] relative overflow-hidden bg-white">
        <Link to='/home' className="fixed right-2 top-2 h-10 w-10 bg-white flex items-center justify-center rounded-full z-[1000] shadow-lg">
            <i className="text-lg font-medium ri-home-5-line"></i>
        </Link>

        <div className="absolute inset-0 z-0">
          <LeafletMap
            markers={mapMarkers}
            route={route}
            center={userLocation}
            liveLocation={userLocation}
            liveMarkers={captainMarkers}
            fitBottomPadding={bottomSheetPadding}
            className="h-full w-full"
          />
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-10 bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,0.15)] p-4 max-h-[68%] overflow-y-auto">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-4"></div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center text-xl font-bold uppercase">
                {captainName.charAt(0)}
              </span>
              <div>
                <h2 className="text-lg font-medium capitalize leading-tight">{captainName}</h2>
                <p className="text-md text-gray-600 capitalize">{vehicleLabel}</p>
              </div>
            </div>
            <div className="text-right">
              <h4 className="text-xl font-semibold uppercase">{plate}</h4>
              <p className="text-sm text-gray-500">Cash Payment</p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-3 mb-3">
            <div className="flex items-start gap-4 py-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-600 mt-1.5 shrink-0"></span>
              <div>
                <h3 className="text-base font-medium leading-tight">{truncateTwoLines(pickup)}</h3>
                <p className="text-sm text-gray-600 mt-0.5">Pickup</p>
              </div>
            </div>
            <div className="border-t border-dashed border-gray-300 my-1"></div>
            <div className="flex items-start gap-4 py-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 mt-1.5 shrink-0"></span>
              <div>
                <h3 className="text-base font-medium leading-tight">{truncateTwoLines(destination)}</h3>
                <p className="text-sm text-gray-600 mt-0.5">Destination</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between bg-yellow-50 border border-yellow-300 rounded-xl p-3 mb-3">
            <div className="flex items-center gap-3">
              <i className="ri-key-2-fill text-2xl text-yellow-700"></i>
              <div>
                <h3 className="text-lg font-medium">
                  OTP: <span className="font-bold tracking-widest">{otp}</span>
                </h3>
                <p className="text-sm text-gray-600 -mt-1">Share this OTP with your captain</p>
              </div>
            </div>
            <div className="text-right">
              <h3 className="text-xl font-semibold">PKR {fare}</h3>
              <p className="text-sm text-gray-500">Cash</p>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default Riding;
