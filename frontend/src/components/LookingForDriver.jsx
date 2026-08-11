import UberCarIcon from '../assets/uber-icon-removebg-preview.png'

const LookingForDriver = (props) => {
  const vehicle = props.selectedVehicle;
  const captains = Array.isArray(props.captains) ? props.captains : [];

  const formatAddress = (addr, fallback) => {
    if (!addr) return { primary: fallback || '', secondary: '' };
    const parts = addr.split(',').map((p) => p.trim()).filter(Boolean);
    return {
      primary: parts[0] || addr,
      secondary: parts.slice(1, 3).join(', '),
    };
  };

  const pickup = formatAddress(props.pickup, 'Pickup');
  const destination = formatAddress(props.destination, 'Destination');

  const vehicleLabel = (captain) => {
    const v = captain?.vehicle;
    if (!v) return 'Unknown vehicle';
    return [v.vehicleType, v.color, v.plate].filter(Boolean).join(' · ');
  };

  const captainName = (captain) => {
    const f = captain?.fullName;
    if (!f) return 'Unknown captain';
    return `${f.firstName || ''} ${f.lastName || ''}`.trim() || 'Unknown captain';
  };

  return (
    <>
      <div>
        <h5
          onClick={() => {
            props.setVehicleFound(false);
            props.setWaitingForDriver(true);
          }}
          className="w-full flex justify-center items-center font-bold text-lg text-gray-600"
        >
          <i className="ri-arrow-down-wide-line"></i>
        </h5>
        <h3 className="text-2xl font-semibold mb-2">Looking for a Driver</h3>

        <div className="flex justify-between gap-2 flex-col items-center">
          <img src={vehicle?.icon || UberCarIcon} className="w-36" alt="vehicle" />
          <div className="w-full">
            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{pickup.primary}</h3>
                <p className="text-sm text-gray-600">{pickup.secondary}</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="text-lg ri-map-pin-2-fill"></i>
              <div>
                <h3 className="text-lg font-medium">{destination.primary}</h3>
                <p className="text-sm text-gray-600">{destination.secondary}</p>
              </div>
            </div>

            <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
              <i className="ri-currency-line"></i>
              <div>
                <h3 className="text-lg font-medium">PKR {vehicle?.fare ?? '—'}</h3>
                <p className="text-sm -mt-1 text-gray-600">{vehicle?.type || 'Ride'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-2">
          <h4 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <i className="ri-taxi-line"></i>
            Online Captains ({captains.length})
          </h4>

          {captains.length === 0 ? (
            <p className="text-sm text-gray-500 bg-gray-100 p-3 rounded-lg text-center">
              No captains available nearby right now
            </p>
          ) : (
            <ul className="max-h-40 overflow-y-auto space-y-2">
              {captains.map((captain) => (
                <li
                  key={String(captain._id)}
                  className="flex items-center justify-between bg-gray-100 rounded-lg p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center font-semibold uppercase">
                      {captainName(captain).charAt(0)}
                    </span>
                    <div>
                      <h5 className="font-medium leading-tight">{captainName(captain)}</h5>
                      <p className="text-xs text-gray-600">{vehicleLabel(captain)}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-green-700">
                    {captain.distance != null ? `${captain.distance} km` : 'Online'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

export default LookingForDriver;
