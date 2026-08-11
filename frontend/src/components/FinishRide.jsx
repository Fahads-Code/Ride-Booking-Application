import { useNavigate } from "react-router-dom";
import UberCarIcon from "../assets/uber-icon-removebg-preview.png";
import DriverImage from "/src/assets/driver-image.avif";
import { truncateTwoLines } from "../utils/helpers";

const FinishRide = (props) => {
  const ride = props.ride || {};
  const navigate = useNavigate();

  const handleFinishRide = () => {
    if (ride._id && props.sendMessage) {
      props.sendMessage("finishRide", { rideId: ride._id });
    }
    navigate("/captianHome");
  };

  return (
    <>
      <div className="h-screen pt-4">
        <h5 className="w-full flex justify-center items-center font-bold text-lg text-gray-600">
          <i
            onClick={() => {
              props.setFinishRidePanal(false);
            }}
            className="ri-arrow-down-wide-line"
          ></i>
        </h5>
        <h3 className="text-2xl font-semibold mb-5">
          Finish This Ride
        </h3>

        <div className="flex items-center justify-between mt-3 border-2 border-yellow-400 p-4 rounded-xl my-2">
          <div className="flex items-center gap-3">
            <img
              src={DriverImage}
              className="w-10 h-10 rounded-full object-cover"
              alt=""
            />
            <h2 className="text-xl font-medium">{ride.userName || 'Passenger'}</h2>
          </div>
          <h5 className="text-lg font-semibold capitalize">{ride.vehicleType || 'Ride'}</h5>
        </div>

        <div className="flex justify-between gap-2 flex-col items-center">
          <div className="w-full">
            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{truncateTwoLines(ride.pickup || 'Pickup')}</h3>
                <p className="text-sm text-gray-600">Pickup</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{truncateTwoLines(ride.destination || 'Destination')}</h3>
                <p className="text-sm text-gray-600">Destination</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3">
              <i className="ri-currency-line"></i>
              <div>
                <h3 className="text-lg font-medium">PKR {ride.fare ?? '—'}</h3>
                <p className="text-sm -mt-1 text-gray-600">Cash</p>
              </div>
            </div>
          </div>

          <div className="mt-6 mb-6 w-full">
            <button
              onClick={handleFinishRide}
              className="w-full flex justify-center bg-green-600 text-white font-semibold p-3 rounded-lg"
            >
              Finish Ride
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default FinishRide;
