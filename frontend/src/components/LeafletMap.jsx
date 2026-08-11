import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "remixicon/fonts/remixicon.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const defaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

const COLORS = {
  blue: "#3b82f6",
  green: "#16a34a",
  red: "#ef4444",
};

const makePinIcon = (color) =>
  L.divIcon({
    className: "",
    html: `<div style="width:20px;height:20px;background:${color};border:3px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.4);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

const liveDotIcon = L.divIcon({
  className: "",
  html: `<div class="uber-live-dot"><div class="uber-live-dot__pulse"></div><div class="uber-live-dot__core"></div></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const carIcon = L.divIcon({
  className: "",
  html: `<div style="width:32px;height:32px;background:#111827;border:2px solid #fff;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.4);"><i class="ri-car-fill" style="color:#fff;font-size:16px;"></i></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const DEFAULT_CENTER = [24.8607, 67.0011];

const LeafletMap = ({
  markers = [],
  route = [],
  center = null,
  zoom = 13,
  className = "",
  onMapReady,
  liveLocation = null,
  liveMarkers = [],
  follow = false,
  fitBottomPadding = 0,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const liveDotRef = useRef(null);
  const carMarkersRef = useRef([]);
  const onMapReadyRef = useRef(onMapReady);

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const initial =
      center && center.lat != null && center.lng != null
        ? [center.lat, center.lng]
        : DEFAULT_CENTER;

    map.setView(initial, zoom);
    mapRef.current = map;
    liveDotRef.current = null;
    carMarkersRef.current = [];
    layerRef.current = null;
    if (onMapReadyRef.current) onMapReadyRef.current(map);

    return () => {
      map.remove();
      mapRef.current = null;
      liveDotRef.current = null;
      carMarkersRef.current = [];
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center || center.lat == null || center.lng == null) return;

    const hasMarkers = (markers || []).some(
      (m) => m && m.lat != null && m.lng != null,
    );
    if (!hasMarkers && !follow) {
      map.setView([center.lat, center.lng], zoom, { animate: true });
    }
  }, [center, markers, zoom, follow]);

  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !follow ||
      !liveLocation ||
      liveLocation.lat == null ||
      liveLocation.lng == null
    ) {
      return;
    }

    const mapCenter = map.getCenter();
    const dLat = liveLocation.lat - mapCenter.lat;
    const dLng = liveLocation.lng - mapCenter.lng;
    if (Math.abs(dLat) < 0.00002 && Math.abs(dLng) < 0.00002) return;

    map.setView([liveLocation.lat, liveLocation.lng], map.getZoom(), {
      animate: true,
    });
  }, [follow, liveLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (
      !liveLocation ||
      liveLocation.lat == null ||
      liveLocation.lng == null
    ) {
      return;
    }

    if (liveDotRef.current) {
      liveDotRef.current.setLatLng([liveLocation.lat, liveLocation.lng]);
      return;
    }

    const dot = L.marker([liveLocation.lat, liveLocation.lng], {
      icon: liveDotIcon,
      interactive: false,
      keyboard: false,
    });
    dot.addTo(map);
    liveDotRef.current = dot;
  }, [liveLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const incoming = (liveMarkers || []).filter(
      (m) => m && m.lat != null && m.lng != null,
    );
    const stored = carMarkersRef.current;

    while (stored.length < incoming.length) {
      const marker = L.marker([0, 0], {
        icon: carIcon,
        interactive: false,
        keyboard: false,
      });
      marker.addTo(map);
      stored.push(marker);
    }

    stored.forEach((marker, index) => {
      const item = incoming[index];
      if (item) {
        marker.setLatLng([item.lat, item.lng]);
        if (item.label) {
          marker.bindPopup(
            `<div style="font-family:sans-serif;font-size:13px;">${item.label}</div>`,
          );
        }
      }
    });
  }, [liveMarkers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    const layer = L.featureGroup();

    const validMarkers = (markers || []).filter(
      (m) => m && m.lat != null && m.lng != null,
    );

    validMarkers.forEach((m) => {
      const icon = m.color
        ? makePinIcon(COLORS[m.color] || COLORS.blue)
        : defaultIcon;
      const marker = L.marker([m.lat, m.lng], { icon });
      if (m.label) {
        marker.bindPopup(
          `<div style="font-family:sans-serif;font-size:13px;">${m.label}</div>`,
        );
      }
      layer.addLayer(marker);
    });

    const validRoute = (route || []).filter(
      (p) => p && p.lat != null && p.lng != null,
    );
    if (validRoute.length >= 2) {
      const positions = validRoute.map((p) => [p.lat, p.lng]);
      L.polyline(positions, {
        color: "#d1d5db",
        weight: 8,
        opacity: 0.6,
      }).addTo(layer);
      L.polyline(positions, {
        color: "#111827",
        weight: 4,
        opacity: 1,
      }).addTo(layer);
    }

    if (layer.getLayers().length > 0) {
      layer.addTo(map);
      const fitOptions =
        fitBottomPadding > 0
          ? {
              maxZoom: 16,
              paddingBottomLeft: [50, fitBottomPadding],
              paddingTopRight: [50, 50],
            }
          : { maxZoom: 16, padding: [50, 50] };
      map.fitBounds(layer.getBounds(), fitOptions);
    }

    layerRef.current = layer;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [markers, route, fitBottomPadding]);

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      style={{ minHeight: "200px" }}
    />
  );
};

export default LeafletMap;
