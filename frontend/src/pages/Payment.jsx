import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import UberCarIcon from "../assets/uber-icon-removebg-preview.png";
import { useMemo } from "react";
import { truncateTwoLines } from "../utils/helpers";
import LeafletMap from "../components/LeafletMap";
import { useRideMapData } from "../hooks/useRideMapData";

const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    captain,
    ride,
    pickupCoords: statePickup,
    destinationCoords: stateDest,
  } = location.state || {};

  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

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

  const handlePay = () => {
    if (processing || paid) return;
    setProcessing(true);

    setTimeout(() => {
      setProcessing(false);
      setPaid(true);
    }, 1500);
  };

  const handleDone = () => {
    navigate("/ride-finished", {
      state: { captain, ride, pickupCoords, destinationCoords },
    });
  };

  return (
    <>
      <div className="h-[100dvh] relative overflow-hidden">
        <Link
          to="/riding"
          state={{ captain, ride, pickupCoords, destinationCoords }}
          className="fixed right-2 top-2 h-10 w-10 bg-white flex items-center justify-center rounded-full z-[1000]"
        >
          <i className="text-lg font-medium ri-arrow-left-line"></i>
        </Link>
        <div className="h-[10%]">
          <LeafletMap
            markers={mapMarkers}
            route={route}
            className="h-full w-full"
          />
        </div>
        <div className="h-[90%] pt-10" >
          <div className="p-4 flex flex-col justify-center min-h-full">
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
                <p className="text-sm text-gray-600">{truncateTwoLines(destination)}</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="ri-currency-line"></i>
              <div>
                <h3 className="text-lg font-medium">PKR {fare}</h3>
                <p className="text-sm -mt-1 text-gray-600">Total Fare</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3">
              <i className="ri-secure-payment-line"></i>
              <div>
                <h3 className="text-lg font-medium">Payment Method</h3>
                <p className="text-sm -mt-1 text-gray-600">Cash</p>
              </div>
            </div>
          </div>

          {paid ? (
            <>
              <div className="mt-4 flex items-center gap-3 rounded-lg bg-green-50 p-3 border border-green-200">
                <span className="w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center">
                  <i className="text-lg ri-check-double-line"></i>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-green-700">
                    Payment Successful!
                  </h3>
                  <p className="text-sm text-gray-600">PKR {fare} has been paid.</p>
                </div>
              </div>
              <button
                onClick={handleDone}
                className="w-full rounded-lg bg-black p-3 text-white font-semibold mt-4"
              >
                Continue
              </button>
            </>
          ) : (
            <button
              onClick={handlePay}
              disabled={processing}
              className={`w-full rounded-lg p-3 flex justify-center items-center text-white font-semibold mt-4 ${processing ? "bg-gray-400" : "bg-green-700"}`}
            >
              {processing ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <i className="ri-loader-4-line animate-spin"></i>
                  Processing...
                </span>
              ) : (
                "Make a Payment"
              )}
            </button>
          )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Payment;
