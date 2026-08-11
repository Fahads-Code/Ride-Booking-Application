import UberCarIcon from '../assets/uber-icon-removebg-preview.png'
import { truncateTwoLines } from '../utils/helpers'

const WaitingForDriver = (props) => {
  const captain = props.captain;
  const ride = props.ride || {};

  const captainName = (captain?.fullName)
    ? `${captain.fullName.firstName || ''} ${captain.fullName.lastName || ''}`.trim()
    : 'Captain';
  const vehicle = captain?.vehicle || {};
  const vehicleLabel = [vehicle.vehicleType, vehicle.color].filter(Boolean).join(' · ');
  const plate = vehicle.plate || '---';

  const locationText = props.captainLocation
    ? `Driver live: ${props.captainLocation.lat.toFixed(5)}, ${props.captainLocation.lng.toFixed(5)}`
    : "Driver location not available yet";

  return (
    <>
      <div>
        <h5
          onClick={() => {
            props.setWaitingForDriver(false);
          }}
          className="w-full flex justify-center items-center font-bold text-lg text-gray-600"
        >
          <i className="ri-arrow-down-wide-line"></i>
        </h5>

        <div className='flex items-center justify-between mb-5'>
          <img className='w-30' src={UberCarIcon} alt="" />
          <div>
            <h2 className='text-lg font-medium capitalize'>{captainName}</h2>
            <h4 className='text-xl font-semibold -mt-1 -mb-1 uppercase'>{plate}</h4>
            <p className='text-sm text-gray-600 capitalize'>{vehicleLabel}</p>
          </div>
        </div>

        <div className='mb-4 p-3 rounded-xl bg-gray-100'>
          <p className='text-sm text-gray-700'>{locationText}</p>
        </div>

        <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
          <i className="text-lg ri-map-pin-2-fill"></i>
          <div>
            <h3 className="text-lg font-medium">{truncateTwoLines(ride.pickup || 'Pickup')}</h3>
            <p className="text-sm text-gray-600">{truncateTwoLines(ride.destination || 'Destination')}</p>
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
    </>
  );
};

export default WaitingForDriver;
