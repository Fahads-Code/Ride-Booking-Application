import { useLocation, useNavigate } from "react-router-dom";
import UberCarIcon from "../assets/uber-icon-removebg-preview.png";
import { useMemo } from "react";
import { truncateTwoLines } from "../utils/helpers";
import LeafletMap from "../components/LeafletMap";
import { useRideMapData } from "../hooks/useRideMapData";

const RideFinished = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    captain,
    ride,
    pickupCoords: statePickup,
    destinationCoords: stateDest,
  } = location.state || {};

  const captainName = captain?.fullName
    ? `${captain.fullName.firstName || ''} ${captain.fullName.lastName || ''}`.trim()
    : 'Captain';
  const vehicle = captain?.vehicle || {};
  const vehicleLabel = [vehicle.vehicleType, vehicle.color].filter(Boolean).join(' · ');
  const plate = vehicle.plate || '---';
  const pickup = ride?.pickup || 'Pickup';
  const destination = ride?.destination || 'Destination';
  const fare = ride?.fare ?? '—';

  const { pickupCoords, destinationCoords, route } = useRideMapData({
    pickupText: pickup,
    destinationText: destination,
    pickupCoords: statePickup,
    destinationCoords: stateDest,
  });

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

  return (
    <>
      <div className="h-dvh relative flex flex-col overflow-hidden">
        <div className="h-[30%]">
          <LeafletMap
            markers={mapMarkers}
            route={route}
            className="h-full w-full"
          />
        </div>

        <div className="h-[70%] p-4 flex flex-col justify-center overflow-y-auto">
          <div className="flex items-center justify-between mb-9">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-green-600 text-white flex items-center justify-center">
                <i className="text-xl ri-check-double-line"></i>
              </span>
              <h2 className="text-xl font-semibold">Ride Finished!</h2>
            </div>
            <div className="text-right">
              <h4 className="text-sm text-gray-600">Total Fare</h4>
              <h3 className="text-lg font-semibold">PKR {fare}</h3>
            </div>
          </div>

          <div className="flex items-center justify-between mb-3">
            <img className="w-24" src={UberCarIcon} alt="" />
            <div className="text-right">
              <h2 className="text-lg font-medium capitalize">{captainName}</h2>
              <h4 className="text-xl font-semibold -mt-1 -mb-1 uppercase">
                {plate}
              </h4>
              <p className="text-md text-gray-600 capitalize">{vehicleLabel}</p>
            </div>
          </div>

          <div className="w-full">
            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{truncateTwoLines(pickup)}</h3>
                <p className="text-sm text-gray-600">Pickup</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{truncateTwoLines(destination)}</h3>
                <p className="text-sm text-gray-600">Destination</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate("/home")}
            className="w-full rounded-lg bg-black text-white font-semibold p-3 mt-4"
          >
            Back to Home
          </button>
        </div>
      </div>
    </>
  );
};

export default RideFinished;
