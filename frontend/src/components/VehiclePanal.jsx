import UberCarIcon from '../assets/uber-icon-removebg-preview.png'
import UberCarIcon2 from '../assets/white-car.png'
import UberBikeIcon1 from '../assets/motorbike.png'
import UberAutoIcon from '../assets/uber-auto.jpg'

const VehiclePanal = (props) => {
    const vehicles = (props.vehicles || []).map((vehicle) => {
        let icon = UberCarIcon;

        if (vehicle.icon === 'car') {
            icon = UberCarIcon2;
        } else if (vehicle.icon === 'moto') {
            icon = UberBikeIcon1;
        } else if (vehicle.icon === 'auto') {
            icon = UberAutoIcon;
        }

        return {
            ...vehicle,
            icon,
        };
    });

    return (
        <>
            <h3 className='text-2xl font-bold '>Choose a vehicle</h3>
            <h5
                onClick={() => {
                    props.setVehiclePanal(false);
                    props.setPanalOpen(false);
                }}
                className='w-full mb-1 flex justify-center items-center text-lg text-gray-500'><i className='ri-arrow-down-wide-line'></i></h5>
            {props.fareLoading && (
                <div className='text-sm text-gray-500 py-3'>Loading fares...</div>
            )}
            {props.fareError && (
                <div className='text-sm text-red-500 py-3'>{props.fareError}</div>
            )}
            {!props.fareLoading && !props.fareError && vehicles.map((vehicle) => (
                <div
                    key={vehicle.type}
                    onClick={() => props.onSelectVehicle(vehicle)}
                    className='flex p-3 mb-2 w-full border-2 border-gray-100 active:border-black rounded-xl items-center justify-between'
                >
                    <div className='w-14 flex justify-center'>
                        <img src={vehicle.icon} className='h-12 w-12 object-contain' />
                    </div>
                    <div className='w-1/2 ml-3'>
                        <h4 className='text-base font-medium'>{vehicle.type} <span><i className='ri-user-3-fill'></i>{vehicle.seats}</span></h4>
                        <h5 className='text-sm font-medium'>{vehicle.eta}</h5>
                        <p className='text-sm font-medium'>Affordable, compact rides</p>
                    </div>
                    <h2 className='text-xl font-semibold'>Rs {vehicle.fare}</h2>
                </div>
            ))}
        </>
    )
}

export default VehiclePanal