import axios from "axios";

export const geocodeAddress = async (address) => {
  if (!address || !address.trim()) return null;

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

export const fetchRoute = async (origin, destination) => {
  try {
    const response = await axios.get(
      `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`,
    );
    const coords = response.data?.routes?.[0]?.geometry?.coordinates || [];
    return coords.map(([lng, lat]) => ({ lat, lng }));
  } catch (err) {
    console.error("Route fetch failed:", err);
    return [];
  }
};
