import UberCarIcon from "../assets/uber-icon-removebg-preview.png";
import DriverImage from "/src/assets/driver-image.avif";
import { useMemo } from "react";
import { truncateTwoLines, calculateDistanceKm } from "../utils/helpers";

const RidePopup = (props) => {
  const rideData = props.rideData;

  const liveDistanceKm = useMemo(() => {
    const captainLoc = props.captainLocation;
    const pickupLoc = rideData?.pickupLocation;

    if (
      captainLoc &&
      typeof captainLoc.lat === 'number' &&
      typeof captainLoc.lng === 'number' &&
      pickupLoc &&
      typeof pickupLoc.lat === 'number' &&
      typeof pickupLoc.lng === 'number'
    ) {
      return calculateDistanceKm(captainLoc.lat, captainLoc.lng, pickupLoc.lat, pickupLoc.lng);
    }

    return null;
  }, [props.captainLocation, rideData]);

  if (!rideData) {
    return null;
  }

  const displayDistance =
    liveDistanceKm !== null
      ? `${liveDistanceKm.toFixed(2)} KM`
      : typeof rideData.captainDistance === 'number'
        ? `${rideData.captainDistance} KM`
        : '-- KM';

  return (
    <>
      <h5
        onClick={() => {
          props.setRidePopup(false);
        }}
        className="w-full flex justify-center items-center font-bold text-lg text-gray-600"
      >
        <i className="ri-arrow-down-wide-line"></i>
      </h5>
      <h3 className="text-2xl font-semibold mb-5">New Ride Available!</h3>

      <div className="flex items-center justify-between mt-3 bg-yellow-400 p-3 rounded-xl my-2">
        <div className="flex items-center gap-3">
          <img
            src={DriverImage}
            className="w-10 h-10 rounded-full object-cover"
            alt=""
          />
          <h2 className="text-xl font-medium">{rideData.userName || 'Passenger'}</h2>
        </div>
        <h5 className="text-lg font-semibold">{displayDistance}</h5>
      </div>

      <div className="flex justify-between gap-2 flex-col items-center">
        <div className="w-full">
          <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
            <i className="text-lg ri-map-pin-2-fill"></i>
            <div>
              <h3 className="text-lg font-medium">Pickup</h3>
              <p className="text-sm text-gray-600">{truncateTwoLines(rideData.pickup)}</p>
            </div>
          </div>

          <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
            <i className="text-lg ri-map-pin-2-fill"></i>
            <div>
              <h3 className="text-lg font-medium">Destination</h3>
              <p className="text-sm text-gray-600">{truncateTwoLines(rideData.destination)}</p>
            </div>
          </div>

          <div className="flex items-center gap-5 p-3">
            <i className="ri-currency-line"></i>
            <div>
              <h3 className="text-lg font-medium">PKR {rideData.fare}</h3>
              <p className="text-sm -mt-1 text-gray-600">Cash</p>
            </div>
          </div>
        </div>

        <div className="w-full justify-between flex">
          <button
            onClick={() => {
              try {
                if (props.sendMessage) {
                  props.sendMessage('ignoreRide', { rideId: rideData._id, captainId: props.captainId });
                }
              } catch (e) {
                console.warn('ignoreRide send failed', e);
              }

              props.setRidePopup(false);
              props.setConfirmRidePopup(false);
            }}
            className="rounded-lg bg-gray-300 py-3 px-10 text-gray-700 font-semibold"
          >
            Ignore
          </button>
          <button
            onClick={() => {
              props.onAccept();
            }}
            className="rounded-lg bg-green-700 py-3 px-10 text-white font-semibold"
          >
            Accept
          </button>
        </div>
      </div>
    </>
  );
};

export default RidePopup;

