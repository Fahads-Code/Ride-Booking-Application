import UberCarIcon from "../assets/uber-icon-removebg-preview.png";
import DriverImage from "/src/assets/driver-image.avif";
import { useState, useMemo, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { truncateTwoLines, calculateDistanceKm } from "../utils/helpers";
import { SocketDataContext } from "../context/SocketContext";

const ConfirmRidePopup = (props) => {
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [starting, setStarting] = useState(false);
  const rideData = props.rideData;
  const { receiveMessage } = useContext(SocketDataContext);
  const navigate = useNavigate();
  const sendMessage = props.sendMessage;
  const captainId = props.captainId;

  const submitHandler = (e) => {
    e.preventDefault();
    if (!otp.trim() || !rideData?._id || starting) return;
    setOtpError('');
    setStarting(true);
    sendMessage("startRide", {
      rideId: rideData._id,
      captainId,
      otp: otp.trim(),
    });
  };

  useEffect(() => {
    const cleanupError = receiveMessage("startRideError", (data) => {
      setOtpError(data?.message || "Invalid OTP. Please try again.");
      setStarting(false);
    });

    const cleanupStarted = receiveMessage("rideStarted", () => {
      setStarting(false);
      navigate("/captianRiding", { state: { ride: rideData } });
    });

    return () => {
      cleanupError();
      cleanupStarted();
    };
  }, [receiveMessage, navigate, rideData]);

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
      <div className="min-h-screen pt-4 pb-6">
        <h5
          onClick={() => {
            props.setRidePopup(false);
            props.setConfirmRidePopup(false);
          }}
          className="w-full flex justify-center items-center font-bold text-lg text-gray-600"
        >
          <i className="ri-arrow-down-wide-line"></i>
        </h5>
        <h3 className="text-2xl font-semibold mb-5">
          Confirm This Ride To Start!
        </h3>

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

          <div className="mt-6 w-full">
            <form
              onSubmit={(e) => {
                submitHandler(e);
              }}
            >
              <input
                type="text"
                value={otp}
                placeholder="Enter OTP"
                inputMode="numeric"
                maxLength={6}
                className="bg-[#eee] pl-5 pr-4 font-mono py-2 text-lg rounded-lg w-full"
                onChange={(details) => {
                  setOtp(details.target.value);
                  setOtpError('');
                }}
              />
              {otpError && (
                <p className="text-sm text-red-500 mt-2">{otpError}</p>
              )}
              <button
                type="submit"
                disabled={starting}
                className={`w-full mt-5 rounded-lg p-3 flex justify-center items-center text-white font-semibold ${starting ? 'bg-gray-400' : 'bg-green-700'}`}
              >
                {starting ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <i className="ri-loader-4-line animate-spin"></i>
                    Starting Ride...
                  </span>
                ) : (
                  "Confirm Ride"
                )}
              </button>
              <button
                onClick={() => {
                  props.setConfirmRidePopup(false);
                }}
                className="w-full mt-2 rounded-lg bg-red-500 p-3 text-white font-semibold"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};

export default ConfirmRidePopup;

