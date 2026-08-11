import UberCarIcon from "../assets/uber-icon-removebg-preview.png";

const ConfirmRide = (props) => {
  const vehicle = props.selectedVehicle;

  const formatAddress = (addr, fallback) => {
    if (!addr) return { primary: fallback || "", secondary: "" };
    const parts = addr.split(",").map((p) => p.trim()).filter(Boolean);
    const primary = parts[0] || addr;
    const secondary = parts.slice(1, 3).join(", ");
    return { primary, secondary };
  };

  return (
    <>
      <div>
        <h5
          onClick={() => {
            props.setConfirmRidePanal(false);
          }}
          className="w-full flex justify-center items-center font-bold text-lg text-gray-600"
        >
          <i className="ri-arrow-down-wide-line"></i>
        </h5>
        <h3 className="text-2xl font-semibold mb-5">Confirm your ride</h3>

        <div className="flex justify-between gap-2 flex-col items-center">
          <img src={vehicle?.icon || UberCarIcon} className="w-40" alt="vehicle" />
          <div className="w-full">
            {(() => {
              const p = formatAddress(props.pickup, 'Pickup');
              return (
                <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
                  <i className="text-lg ri-map-pin-2-fill"></i>
                  <div>
                    <h3 className="text-lg font-medium">{p.primary}</h3>
                    <p className="text-sm text-gray-600">{p.secondary}</p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const d = formatAddress(props.destination, 'Destination');
              return (
                <div className="flex items-center gap-5 p-3 border-b-2 border-gray-200">
                  <i className="text-lg ri-map-pin-2-fill"></i>
                  <div>
                    <h3 className="text-lg font-medium">{d.primary}</h3>
                    <p className="text-sm text-gray-600">{d.secondary}</p>
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center gap-5 p-3">
              <i className="ri-currency-line"></i>
              <div>
                <h3 className="text-lg font-medium">PKR {vehicle?.fare ?? '—'}</h3>
                <p className="text-sm -mt-1 text-gray-600">{vehicle?.type || ''}</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              props.onConfirm?.();
            }}
            disabled={props.searching}
            className={`w-full rounded-lg p-3 text-white font-semibold transition ${props.searching ? "bg-gray-400 cursor-wait" : "bg-green-700"}`}
          >
            {props.searching ? (
              <span className="inline-flex items-center justify-center gap-2">
                <i className="ri-loader-4-line animate-spin"></i>
                Searching riders...
              </span>
            ) : (
              "Confirm Ride"
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default ConfirmRide;
