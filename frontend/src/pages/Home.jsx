import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import uberLogo from "/src/assets/uber-logo-png-1584.png";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import "remixicon/fonts/remixicon.css";
import LocationSearchPanal from "../components/LocationSearchPanal";
import VehiclePanal from "../components/VehiclePanal";
import ConfirmRide from "../components/ConfirmRide";
import LookingForDriver from "../components/LookingForDriver";
import WaitingForDriver from "../components/WaitingForDriver";
import LeafletMap from "../components/LeafletMap";
import { SocketDataContext } from "../context/SocketContext";

const Home = () => {
  const [location, setLocation] = useState("");
  const [destination, setDestination] = useState("");
  const [panalOpen, setPanalOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [activeField, setActiveField] = useState("pickup");
  const [suggestionError, setSuggestionError] = useState("");
  const panalRef = useRef(null);
  const panalCloseRef = useRef(null);
  const [vehiclePanal, setVehiclePanal] = useState(false);
  const vehiclePanalRef = useRef(null);
  const [confirmRidePanal, setConfirmRidePanal] = useState(false);
  const confirmRidePanalRef = useRef(null);
  const [vehicleFound, setVehicleFound] = useState(false);
  const vehicleFoundRef = useRef(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [waitingForDriver, setWaitingForDriver] = useState(false);
  const [captainLocation, setCaptainLocation] = useState(null);
  const [acceptedCaptain, setAcceptedCaptain] = useState(null);
  const [acceptedRide, setAcceptedRide] = useState(null);
  const WaitingForDriverRef = useRef(null);
  const [rideFareOptions, setRideFareOptions] = useState([]);
  const [fareLoading, setFareLoading] = useState(false);
  const [fareError, setFareError] = useState("");
  const [nearbyCaptains, setNearbyCaptains] = useState([]);
  const [searchingRiders, setSearchingRiders] = useState(false);
  const [pickupCoords, setPickupCoords] = useState(null);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [route, setRoute] = useState([]);
  const pendingGeocodeRef = useRef(null);
  const watchIdRef = useRef(null);
  const mapRef = useRef(null);
  const { sendMessage, receiveMessage } = useContext(SocketDataContext);
  const navigate = useNavigate();

  const getUserIdFromToken = (token) => {
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload._id || payload.id || payload.userId || null;
    } catch (error) {
      return null;
    }
  };

  const getCurrentPosition = () =>
    new Promise((resolve) => {
      if (!("geolocation" in navigator)) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        () => {
          console.warn("User denied/blocked location access, falling back to address geocoding");
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
      );
    });

  const submitHandler = (e) => {
    e.preventDefault();
  };

  const geocodeAddress = async (address) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/map/get-coordinates`,
        {
          params: { address },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      if (response?.data && response.data.ltd != null) {
        return { lat: response.data.ltd, lng: response.data.lng };
      }
    } catch (err) {
      console.error("Geocode failed:", err);
    }
    return null;
  };

  const scheduleGeocode = (field, value) => {
    if (pendingGeocodeRef.current) {
      clearTimeout(pendingGeocodeRef.current);
      pendingGeocodeRef.current = null;
    }
    if (!value || !value.trim()) return;

    pendingGeocodeRef.current = setTimeout(async () => {
      pendingGeocodeRef.current = null;
      const coords = await geocodeAddress(value.trim());
      if (field === "pickup") setPickupCoords(coords);
      else setDestinationCoords(coords);
    }, 300);
  };

  useEffect(() => {
    if (!("geolocation" in navigator)) return;

    const handlePosition = (position) => {
      const live = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      setUserLocation(live);
      setLocationError("");
    };

    const handleError = (error) => {
      console.warn("Live location tracking error:", error);
      if (error && error.code === error.PERMISSION_DENIED) {
        setLocationError(
          "Location permission denied. Browser se allow karein, phir locate button dabayein.",
        );
      } else {
        setLocationError(
          "Location nahi mil rahi. Location access allow karein aur dobara koshish karein.",
        );
      }
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePosition,
      handleError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 },
    );

    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  const fetchRoute = async (origin, destination) => {
    try {
      const response = await axios.get(
        `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`,
      );
      const coords =
        response.data?.routes?.[0]?.geometry?.coordinates || [];
      setRoute(
        coords.map(([lng, lat]) => ({ lat, lng })),
      );
    } catch (err) {
      console.error("Route fetch failed:", err);
      setRoute([]);
    }
  };

  useEffect(() => {
    if (pickupCoords && destinationCoords) {
      fetchRoute(pickupCoords, destinationCoords);
    } else {
      setRoute([]);
    }
  }, [pickupCoords, destinationCoords]);

  const handleLocate = async () => {
    const position = await getCurrentPosition();
    if (!position) {
      setLocationError(
        "Location nahi mil rahi. Location access allow karein aur dobara koshish karein.",
      );
      return;
    }
    setUserLocation(position);
    setLocationError("");
    mapRef.current?.flyTo([position.lat, position.lng], 15);
  };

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

  const followLive = !pickupCoords && !destinationCoords;

  const handleFindRide = async () => {
    if (!location.trim() || !destination.trim()) return;

    setFareLoading(true);
    setFareError("");

    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/rides/get-fare`,
        {
          params: {
            pickup: location.trim(),
            destination: destination.trim(),
          },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );

      const fares = [
        {
          type: "Auto",
          key: "auto",
          fare: response?.data?.auto ?? 0,
          icon: "auto",
          eta: "8 mins away",
          seats: 4,
        },
        {
          type: "Car",
          key: "car",
          fare: response?.data?.car ?? 0,
          icon: "car",
          eta: "2 mins away",
          seats: 4,
        },
        {
          type: "Moto",
          key: "motorcycle",
          fare: response?.data?.motorcycle ?? 0,
          icon: "moto",
          eta: "11 mins away",
          seats: 2,
        },
      ];

      setRideFareOptions(fares);
      console.log(
        "Ride fare options:",
        fares.map((vehicle) => ({
          vehicle: vehicle.type,
          fare: `PKR ${vehicle.fare}`,
        })),
      );
      setVehiclePanal(true);
      setPanalOpen(false);
    } catch (err) {
      console.error("Fare fetch failed:", err);
      setFareError("Unable to load fares right now");
    } finally {
      setFareLoading(false);
    }
  };

  const handleVehicleSelect = (vehicle) => {
    setConfirmRidePanal(true);
    setVehiclePanal(false);
    setPanalOpen(false);
    setSelectedVehicle(vehicle);
  };

  const handleConfirmRide = async () => {
    if (!selectedVehicle) return;

    setSearchingRiders(true);

    try {
      const pickupLocation = await getCurrentPosition();
      console.log("User GPS location:", pickupLocation);
      const ride = await createRide(selectedVehicle.key, pickupLocation);
      setNearbyCaptains(ride?.nearbyCaptains || []);
      console.log('Nearby captains within 2km:', ride?.nearbyCaptains || []);
      setVehicleFound(true);
      setConfirmRidePanal(false);
      setWaitingForDriver(false);
    } catch (err) {
      console.error('createRide failed', err);
    } finally {
      setSearchingRiders(false);
    }
  };

  const canFindRide = location.trim() && destination.trim();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userId = getUserIdFromToken(token);

    if (userId) {
      sendMessage("join", { userId, userType: "user" });
    }
  }, [sendMessage]);

  const rideAcceptedStateRef = useRef({ pickupCoords: null, destinationCoords: null, route: [], captainLocation: null });

  useEffect(() => {
    rideAcceptedStateRef.current = { pickupCoords, destinationCoords, route, captainLocation };
  }, [pickupCoords, destinationCoords, route, captainLocation]);

  useEffect(() => {
    const cleanup = receiveMessage("rideAccepted", (data) => {
      console.log("Ride accepted by captain", data);
      const latest = rideAcceptedStateRef.current;
      setVehicleFound(false);
      setWaitingForDriver(false);
      setConfirmRidePanal(false);
      setCaptainLocation(null);
      setAcceptedCaptain(data?.captain || null);
      setAcceptedRide({
        pickup: data?.pickup,
        destination: data?.destination,
        fare: data?.fare,
        otp: data?.otp,
      });

      navigate("/riding", {
        state: {
          captain: data?.captain || null,
          ride: {
            pickup: data?.pickup,
            destination: data?.destination,
            fare: data?.fare,
            otp: data?.otp,
          },
          pickupCoords: data?.pickupLocation || latest.pickupCoords,
          destinationCoords: data?.destinationLocation || latest.destinationCoords,
          route: latest.route,
          captainLocation: latest.captainLocation,
        },
      });
    });

    return cleanup;
  }, [receiveMessage]);

  useEffect(() => {
    const cleanup = receiveMessage("rideIgnored", (data) => {
      console.log("Ride ignored by captain", data);
      setVehicleFound(true);
      setWaitingForDriver(false);
      setConfirmRidePanal(false);
      setAcceptedCaptain(null);
      setAcceptedRide(null);
    });

    return cleanup;
  }, [receiveMessage]);

  useEffect(() => {
    const cleanup = receiveMessage("captainLocationUpdate", (data) => {
      console.log("captainLocationUpdate received:", data);
      if (data?.location) {
        setCaptainLocation(data.location);
      }
    });

    return cleanup;
  }, [receiveMessage]);

  useEffect(() => {
    const activeQuery = activeField === "destination" ? destination : location;

    if (!activeQuery || activeQuery.length < 3) {
      setSuggestions([]);
      setSuggestionError("");
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setSuggestionLoading(true);
      setSuggestionError("");

      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/map/get-suggestions`,
          {
            params: { input: activeQuery },
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            signal: controller.signal,
          },
        );

        setSuggestions(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        if (!axios.isCancel(err)) {
          setSuggestionError("Unable to load suggestions");
          console.error("Suggestion fetch failed:", err);
        }
      } finally {
        setSuggestionLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [location, destination, activeField]);

  const handleSelectSuggestion = (value, item) => {
    if (pendingGeocodeRef.current) {
      clearTimeout(pendingGeocodeRef.current);
      pendingGeocodeRef.current = null;
    }

    const coords =
      item && item.lat != null && item.lon != null
        ? { lat: parseFloat(item.lat), lng: parseFloat(item.lon) }
        : null;

    let nextPickup = location;
    let nextDestination = destination;

    if (activeField === "destination") {
      nextDestination = value;
      setDestination(value);
      setDestinationCoords(coords);
    } else {
      nextPickup = value;
      setLocation(value);
      setPickupCoords(coords);
    }

    setSuggestions([]);

    const bothSelected = nextPickup && nextDestination;
    if (bothSelected) {
      setPanalOpen(false);
      setVehiclePanal(false);
    } else if (activeField === "pickup") {
      setActiveField("destination");
      setPanalOpen(true);
    } else {
      setActiveField("pickup");
      setPanalOpen(true);
    }
  };

  async function createRide(vehicleType, pickupLocation) {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/rides/create`,
        {
          pickup: location,
          destination,
          vehicleType,
          ...(pickupLocation ? { pickupLocation } : {}),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      console.log('Ride created:', response.data);
      return response.data;
    } catch (err) {
      console.error('createRide error:', err);
      throw err;
    }
  }

  useGSAP(() => {
    if (panalOpen) {
      gsap.to(panalRef.current, {
        height: "70%",
        padding: "20px",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
      gsap.to(panalCloseRef.current, {
        opacity: 1,
        duration: 0.3,
        ease: "power2.out",
      });
    } else {
      gsap.to(panalRef.current, {
        height: "0%",
        padding: "0px",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
      gsap.to(panalCloseRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.out",
      });
    }
  }, [panalOpen]);

  useGSAP(() => {
    // warm up compositor layers on mount, before any real interaction
    gsap.set(
      [
        vehiclePanalRef.current,
        confirmRidePanalRef.current,
        vehicleFoundRef.current,
        WaitingForDriverRef.current,
      ],
      {
        y: "100%",
        force3D: true,
      },
    );
  }, []);

  useGSAP(() => {
    if (vehiclePanal) {
      gsap.to(vehiclePanalRef.current, {
        y: "0%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(vehiclePanalRef.current, {
        y: "100%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [vehiclePanal]);

  useGSAP(() => {
    if (confirmRidePanal) {
      gsap.to(confirmRidePanalRef.current, {
        y: "0%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(confirmRidePanalRef.current, {
        y: "100%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [confirmRidePanal]);

  useGSAP(() => {
    if (vehicleFound) {
      gsap.to(vehicleFoundRef.current, {
        y: "0%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(vehicleFoundRef.current, {
        y: "100%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [vehicleFound]);

  useGSAP(() => {
    if (waitingForDriver) {
      gsap.to(WaitingForDriverRef.current, {
        y: "0%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(WaitingForDriverRef.current, {
        y: "100%",
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [waitingForDriver]);

  return (
    <>
      <div className="h-screen relative overflow-hidden">
        <img
          src={uberLogo}
          className="w-16 absolute top-5 left-5 z-10"
          alt="Uber Logo"
        />

        <div className="h-[75%] [@media(max-width:380px)]:h-[70%] w-screen relative z-0">
          <LeafletMap
            markers={mapMarkers}
            route={route}
            center={userLocation}
            liveLocation={userLocation}
            liveMarkers={
              captainLocation
                ? [
                    {
                      lat: captainLocation.lat,
                      lng: captainLocation.lng,
                      label: "Captain",
                    },
                  ]
                : []
            }
            follow={followLive}
            className="h-full w-full"
            onMapReady={(map) => {
              mapRef.current = map;
            }}
          />
         

          {!userLocation && !locationError && (
            <div className="absolute inset-0 z-[1000] bg-white/80 flex items-center justify-center">
              <div className="flex items-center gap-2 text-gray-700">
                <i className="ri-loader-4-line animate-spin text-xl"></i>
                <span>Getting your location...</span>
              </div>
            </div>
          )}

          {!userLocation && locationError && (
            <div className="absolute inset-0 z-[1000] bg-white/80 flex items-center justify-center px-8 text-center">
              <p className="text-red-500 text-sm font-medium">{locationError}</p>
            </div>
          )}
        </div>

        <div className="w-full flex flex-col justify-end h-screen absolute bottom-0 pointer-events-none">
          <div className="[@media(max-width:380px)]:min-h-[30%] min-h-[25%] bg-white w-full p-5 relative z-10 pointer-events-auto">
            <h5
              ref={panalCloseRef}
              onClick={() => setPanalOpen(false)}
              className="absolute opacity-0 text-2xl top-6 right-6 cursor-pointer"
            >
              <i className="ri-arrow-down-wide-line"></i>
            </h5>

            <h4 className="mb-7 text-3xl font-semibold">Find a trip</h4>
            <form
              onSubmit={submitHandler}
              className="flex flex-col gap-3 relative"
            >
              <div className="line absolute w-1 h-16 top-[11%] left-4 bg-gray-700 rounded-full"></div>
              <input
                className="bg-[#eee] pl-10 pr-4 py-2 text-lg rounded-lg w-full"
                value={location}
                type="text"
                placeholder="Add a pick-up location"
                onClick={() => {
                  setPanalOpen(true);
                  setActiveField("pickup");
                }}
                onBlur={() => scheduleGeocode("pickup", location)}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (!e.target.value) setPickupCoords(null);
                }}
              />
              <input
                className="bg-[#eee] pl-10 pr-4 py-2 text-lg rounded-lg w-full"
                value={destination}
                type="text"
                placeholder="Enter your destination"
                onClick={() => {
                  setPanalOpen(true);
                  setActiveField("destination");
                }}
                onBlur={() => scheduleGeocode("destination", destination)}
                onChange={(e) => {
                  setDestination(e.target.value);
                  if (!e.target.value) setDestinationCoords(null);
                }}
              />

              <button
                type="button"
                onClick={handleFindRide}
                disabled={!canFindRide || fareLoading}
                className={`w-full rounded-lg px-4 py-3 text-lg font-semibold text-white shadow-md transition ${fareLoading ? "bg-gray-300 cursor-wait text-gray-800" : canFindRide ? "bg-black hover:bg-gray-800" : "bg-gray-400 cursor-not-allowed"}`}
              >
                {fareLoading ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <i className="ri-loader-4-line animate-spin"></i>
                    Loading...
                  </span>
                ) : (
                  "Find Ride"
                )}
              </button>
            </form>
          </div>
          <div ref={panalRef} className="bg-white h-[0%] overflow-hidden pointer-events-auto">
            <LocationSearchPanal
              setPanalOpen={setPanalOpen}
              vehiclePanal={vehiclePanal}
              setVehiclePanal={setVehiclePanal}
              suggestions={suggestions}
              loading={suggestionLoading}
              activeField={activeField}
              searchText={activeField === "destination" ? destination : location}
              onSelectSuggestion={handleSelectSuggestion}
              suggestionError={suggestionError}
            />
          </div>
        </div>

        <div
          ref={vehiclePanalRef}
          className="fixed z-10 bg-white bottom-0 px-3 py-8 w-full translate-y-full"
        >
          <VehiclePanal
            vehiclePanalRef={vehiclePanalRef}
            setConfirmRidePanal={setConfirmRidePanal}
            setVehiclePanal={setVehiclePanal}
            setPanalOpen={setPanalOpen}
            onSelectVehicle={handleVehicleSelect}
            vehicles={rideFareOptions}
            fareLoading={fareLoading}
            fareError={fareError}
            createRide={createRide}
          />
        </div>

        <div
          ref={confirmRidePanalRef}
          className="fixed z-10 bg-white bottom-0 px-3 pb-6 pt-3 w-full translate-y-full"
        >
          <ConfirmRide
            setConfirmRidePanal={setConfirmRidePanal}
            setVehicleFound={setVehicleFound}
            selectedVehicle={selectedVehicle}
            pickup={location}
            destination={destination}
            searching={searchingRiders}
            onConfirm={handleConfirmRide}
          />
        </div>

        <div
          ref={vehicleFoundRef}
          className="fixed z-20 bg-white bottom-0 px-3 pb-6 pt-3 w-full translate-y-full"
        >
          <LookingForDriver
            setVehicleFound={setVehicleFound}
            setWaitingForDriver={setWaitingForDriver}
            selectedVehicle={selectedVehicle}
            pickup={location}
            destination={destination}
            captains={nearbyCaptains}
          />
        </div>

        <div
          ref={WaitingForDriverRef}
          className="fixed z-20 bg-white bottom-0 px-3 pb-6 pt-3 w-full translate-y-full"
        >
          <WaitingForDriver
            setWaitingForDriver={setWaitingForDriver}
            captainLocation={captainLocation}
            captain={acceptedCaptain}
            ride={acceptedRide}
          />
        </div>
      </div>
    </>
  );
};

export default Home;

