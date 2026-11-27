import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  Heart,
  LocateFixed,
  Navigation,
  Phone,
  Star,
} from 'lucide-react';
import type { LocatorCategory, Place, Review } from '../types';
import { calculateDistanceKm, CITY_COORDINATES } from '../utils/format';

interface LocatorSectionProps {
  places: Place[];
  reviews: Review[];
  savedPlaceIds: string[];
  activeCategory: LocatorCategory | 'All';
  activeCity: string;
  only24Hours: boolean;
  userCoords: { lat: number; lng: number } | null;
  onCategoryChange: (cat: LocatorCategory | 'All') => void;
  onCityChange: (city: string) => void;
  onToggle24Hours: (val: boolean) => void;
  onUseMyLocation: () => void;
  onToggleSavePlace: (placeId: string) => void;
  onOpenPlaceReview: (place: Place) => void;
}

const CATEGORIES: Array<LocatorCategory | 'All'> = [
  'All',
  'Veterinary Clinic',
  'Pet Hotel',
  'Adoption Center',
  'Pet Cremation',
  'Pet Store',
  'Pet Accessories Shop',
];

const CITIES = ['All', 'Manila', 'Quezon City', 'Makati', 'Cebu', 'Davao'];

export const LocatorSection: React.FC<LocatorSectionProps> = ({
  places,
  reviews,
  savedPlaceIds,
  activeCategory,
  activeCity,
  only24Hours,
  userCoords,
  onCategoryChange,
  onCityChange,
  onToggle24Hours,
  onUseMyLocation,
  onToggleSavePlace,
  onOpenPlaceReview,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const referencePoint = useMemo(() => {
    if (userCoords) return userCoords;
    if (activeCity !== 'All' && activeCity in CITY_COORDINATES) {
      return CITY_COORDINATES[activeCity as keyof typeof CITY_COORDINATES];
    }
    return CITY_COORDINATES.Manila;
  }, [userCoords, activeCity]);

  const filteredPlaces = useMemo(() => {
    return places
      .filter((place) => {
        if (activeCategory !== 'All' && place.category !== activeCategory) {
          return false;
        }
        if (
          activeCity !== 'All' &&
          !place.city.toLowerCase().includes(activeCity.toLowerCase())
        ) {
          return false;
        }
        if (only24Hours && !place.is24Hours) {
          return false;
        }
        return true;
      })
      .map((place) => ({
        ...place,
        distanceKm: calculateDistanceKm(
          referencePoint.lat,
          referencePoint.lng,
          place.lat,
          place.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [places, activeCategory, activeCity, only24Hours, referencePoint]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [referencePoint.lat, referencePoint.lng],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update markers & map bounds whenever filtered places or reference point changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // User / Reference location pin
    const refIcon = L.divIcon({
      className: 'adopt-me-ref-pin',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#7c3aed;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(124,58,237,0.5);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    L.marker([referencePoint.lat, referencePoint.lng], { icon: refIcon })
      .bindPopup(userCoords ? 'Your current location' : `${activeCity === 'All' ? 'Manila' : activeCity} Center`)
      .addTo(layer);

    filteredPlaces.forEach((place) => {
      const isSelected = place.id === selectedPlaceId;
      const pinColor = place.is24Hours ? '#e11d48' : '#ec4899';
      const icon = L.divIcon({
        className: 'adopt-me-place-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${
          isSelected ? 34 : 28
        }px;height:${isSelected ? 34 : 28}px;border-radius:9999px;background:${pinColor};color:#fff;font-weight:700;font-size:12px;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(236,72,153,0.45);transform:translate(-50%,-50%);">${
          place.is24Hours ? '24' : '🐾'
        }</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([place.lat, place.lng], { icon })
        .bindPopup(
          `<strong>${place.name}</strong><br/><span style="font-size:12px;">${place.category} · ${place.hoursLabel}</span>`
        )
        .on('click', () => setSelectedPlaceId(place.id));

      marker.addTo(layer);
    });

    if (filteredPlaces.length > 0) {
      const target =
        filteredPlaces.find((p) => p.id === selectedPlaceId) || filteredPlaces[0];
      map.setView([target.lat, target.lng], activeCity === 'All' ? 6 : 12, {
        animate: true,
      });
    } else {
      map.setView([referencePoint.lat, referencePoint.lng], 12);
    }
  }, [filteredPlaces, referencePoint, selectedPlaceId, userCoords, activeCity]);

  return (
    <section id="locator" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Pet Care Locator
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Find trusted Philippine clinics, hotels, shelters, and stores near you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={activeCity}
              onChange={(e) => onCityChange(e.target.value)}
              aria-label="Filter locator by city"
              className="h-10 rounded-full border border-purple-200 bg-white px-4 text-sm font-medium text-slate-800 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#1B152A] dark:text-slate-100"
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city === 'All' ? 'All Philippine Cities' : city}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onToggle24Hours(!only24Hours)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                only24Hours
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>24-Hour Emergency Only</span>
            </button>

            <button
              type="button"
              onClick={onUseMyLocation}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-purple-200 bg-white px-4 text-xs font-semibold text-purple-700 hover:border-pink-400 transition-colors dark:border-purple-800 dark:bg-[#1B152A] dark:text-purple-300 whitespace-nowrap"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{userCoords ? 'GPS Active' : 'Use GPS'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-purple-200/70 hover:border-pink-400 dark:bg-[#1B152A] dark:text-slate-200 dark:border-purple-900/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Map + Results Split */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-purple-200/70 bg-white shadow-sm dark:border-purple-900/50 dark:bg-[#1B152A]">
            <div
              ref={mapContainerRef}
              className="h-[380px] w-full sm:h-[460px]"
              aria-label="Interactive pet services map"
            />
          </div>

          <div className="lg:col-span-5 flex max-h-[460px] flex-col gap-3 overflow-y-auto pr-1">
            {filteredPlaces.length === 0 ? (
              <div className="rounded-3xl border border-purple-200/70 bg-white p-8 text-center dark:border-purple-900/50 dark:bg-[#1B152A]">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No pet places matched this filter.
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Try switching to All Philippine Cities or clearing the 24-hour filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onCityChange('All');
                    onCategoryChange('All');
                    onToggle24Hours(false);
                  }}
                  className="mt-4 rounded-full bg-purple-100 px-4 py-2 text-xs font-semibold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                >
                  Reset Locator Filters
                </button>
              </div>
            ) : (
              filteredPlaces.map((place) => {
                const isSaved = savedPlaceIds.includes(place.id);
                const isSelected = selectedPlaceId === place.id;
                const placeReviewsCount = reviews.filter(
                  (r) => r.targetId === place.id
                ).length;

                return (
                  <div
                    key={place.id}
                    onClick={() => setSelectedPlaceId(place.id)}
                    className={`cursor-pointer rounded-3xl border bg-white p-4 transition-all dark:bg-[#1B152A] ${
                      isSelected
                        ? 'border-pink-500 shadow-md shadow-pink-500/10'
                        : 'border-purple-200/70 hover:border-purple-300 dark:border-purple-900/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
                          {place.category} · {place.city}
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                          {place.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {place.address}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSavePlace(place.id);
                        }}
                        aria-label={isSaved ? 'Remove from saved places' : 'Save place'}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSaved
                            ? 'border-pink-500 bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400'
                            : 'border-purple-200 text-slate-400 hover:text-pink-500 dark:border-purple-800'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                        {place.distanceKm} km away
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span className="font-mono-tabular">
                          {place.rating.toFixed(1)}
                        </span>
                        <span className="text-slate-400">
                          ({place.reviewCount + placeReviewsCount})
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          place.isOpen
                            ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                            : 'font-semibold text-rose-600 dark:text-rose-400'
                        }
                      >
                        {place.isOpen ? place.hoursLabel : 'Closed'}
                      </span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${place.phone.replace(/\s+/g, '')}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-pink-400 dark:border-purple-800 dark:text-slate-200"
                      >
                        <Phone className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Directions</span>
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenPlaceReview(place);
                        }}
                        className="ml-auto text-xs font-semibold text-purple-600 hover:text-pink-600 dark:text-purple-300"
                      >
                        Write review
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
