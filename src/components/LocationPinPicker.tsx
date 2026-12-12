import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocateFixed, MapPin } from 'lucide-react';

interface LocationPinPickerProps {
  lat: number;
  lng: number;
  onChange: (coords: { lat: number; lng: number }) => void;
  onUseGps: () => void;
  gpsLoading?: boolean;
}

export const LocationPinPicker: React.FC<LocationPinPickerProps> = ({
  lat,
  lng,
  onChange,
  onUseGps,
  gpsLoading = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'adopt-me-picker-pin',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:linear-gradient(135deg,#ec4899,#7c3aed);color:#fff;font-size:15px;border:3px solid #fff;box-shadow:0 6px 14px rgba(124,58,237,0.45);cursor:grab;">📍</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    const marker = L.marker([lat, lng], {
      icon: pinIcon,
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setHasInteracted(true);
      onChangeRef.current({
        lat: Number(pos.lat.toFixed(5)),
        lng: Number(pos.lng.toFixed(5)),
      });
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      setHasInteracted(true);
      marker.setLatLng(e.latlng);
      onChangeRef.current({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLatLng();
    if (
      Math.abs(current.lat - lat) > 0.00001 ||
      Math.abs(current.lng - lng) > 0.00001
    ) {
      marker.setLatLng([lat, lng]);
      map.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng]);

  return (
    <div className="rounded-2xl border border-purple-200/80 bg-purple-50/70 p-3 dark:border-purple-800/70 dark:bg-[#241C38]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-pink-500" />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Pin Location on Map
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setHasInteracted(true);
            onUseGps();
          }}
          disabled={gpsLoading}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-3 py-1 text-[11px] font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
        >
          <LocateFixed className="h-3 w-3" />
          <span>{gpsLoading ? 'Locating...' : 'Use My GPS'}</span>
        </button>
      </div>

      <div className="mt-2.5 overflow-hidden rounded-xl border border-purple-200 bg-white dark:border-purple-800 dark:bg-[#1B152A]">
        <div
          ref={containerRef}
          className="h-44 w-full cursor-crosshair"
          aria-label="Interactive GPS pin picker map"
        />
      </div>

      <p className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
        <span>
          {hasInteracted
            ? 'GPS pin updated — tap or drag pin to adjust'
            : 'Tap anywhere on the map or drag the pin'}
        </span>
        <span className="font-mono-tabular font-semibold text-purple-700 dark:text-purple-300">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </p>
    </div>
  );
};
