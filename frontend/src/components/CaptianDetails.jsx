import { useContext, useEffect, useState } from "react";
import DriverImage from "/src/assets/driver-image.avif";
import { captianDataContext } from "../context/CaptianContext";
import { SocketDataContext } from "../context/SocketContext";
import axios from "axios";

const CaptianDetails = () => {
  const { captian } = useContext(captianDataContext);
  const { receiveMessage } = useContext(SocketDataContext);
  const [earnings, setEarnings] = useState(null);
  const [totalRides, setTotalRides] = useState(0);

  useEffect(() => {
    const loadEarnings = () => {
      const token = localStorage.getItem("token");
      if (!token) return Promise.resolve();
      return axios
        .get(`${import.meta.env.VITE_BASE_URL}/captian/earnings`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
          setEarnings(response.data.totalEarnings || 0);
          setTotalRides(response.data.totalRides || 0);
        })
        .catch((error) => {
          console.error("Failed to fetch earnings:", error);
        });
    };

    loadEarnings();
    const cleanup = receiveMessage("rideFinishedCaptain", loadEarnings);
    return cleanup;
  }, [receiveMessage]);

  const name = captian
    ? `${captian.fullName?.firstName ?? ""} ${captian.fullName?.lastName ?? ""}`.trim() || captian.email
    : "Suhaib Mursaleen";
  const earned = `PKR ${earnings ?? 0}`;
  const vehicleColor = captian?.vehicle?.color ?? "Unknown";
  const vehiclePlate = captian?.vehicle?.plate ?? "N/A";
  const capacity = captian?.vehicle?.capacity ?? "N/A";

  return (
    <>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center justify-start gap-2">
          <img
            src={DriverImage}
            className="w-12 h-12 rounded-full object-cover"
            alt=""
          />
          <div>
            <h4 className="text-lg font-medium">{name}</h4>
            <p className="text-sm text-gray-600">{totalRides} rides completed</p>
          </div>
        </div>
        <div>
          <h4 className="text-xl font-semibold">{earned}</h4>
          <p className="text-sm text-gray-600">Earned</p>
        </div>
      </div>

      <div className="flex mt-8 justify-center gap-13 bg-gray-100 p-5 rounded-lg items-center">
        
          <div className="text-center">
          <i className="text-2xl font-thin ri-id-card-line"></i>
          <h4 className="text-lg font-medium">{vehiclePlate}</h4>
          <p className="text-sm text-gray-600">Plate</p>
        </div>
        <div className="text-center">
          <i className="text-2xl font-thin ri-palette-line"></i>
          <h4 className="text-lg font-medium">{vehicleColor}</h4>
          <p className="text-sm text-gray-600">Vehicle Color</p>
        </div>
        <div className="text-center">
          <i className="text-2xl font-thin ri-car-line"></i>
          <h4 className="text-lg font-medium">{capacity}</h4>
          <p className="text-sm text-gray-600">Capacity</p>
        </div>
      
        
      </div>
    </>
  );
};

export default CaptianDetails;
