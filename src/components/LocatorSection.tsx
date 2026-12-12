import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  Heart,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Radar,
  Search,
  Star,
  X,
} from 'lucide-react';
import type {
  LocatorCategory,
  Place,
  Review,
  SellerProfile,
  User,
} from '../types';
import {
  calculateDistanceKm,
  getCityCoordinates,
  PHILIPPINE_CITIES,
  PHILIPPINES_CENTER,
} from '../utils/format';
import { LocationPinPicker } from './LocationPinPicker';

interface LocatorSectionProps {
  places: Place[];
  reviews: Review[];
  savedPlaceIds: string[];
  activeCategory: LocatorCategory | 'All';
  activeCity: string;
  only24Hours: boolean;
  userCoords: { lat: number; lng: number } | null;
  gpsAccuracyMeters?: number | null;
  gpsLocating?: boolean;
  user: User | null;
  sellers: SellerProfile[];
  onCategoryChange: (cat: LocatorCategory | 'All') => void;
  onCityChange: (city: string) => void;
  onToggle24Hours: (val: boolean) => void;
  onUseMyLocation: () => void;
  onSetUserCoords: (coords: { lat: number; lng: number }) => void;
  onToggleSavePlace: (placeId: string) => void;
  onOpenPlaceReview: (place: Place) => void;
  onOpenAuth: () => void;
  onSellerUpdateLocation: (payload: {
    sellerId: string;
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
  }) => Promise<void>;
  onAdminSavePlace: (payload: {
    id?: string;
    name: string;
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
    sellerId?: string;
  }) => Promise<void>;
  onNotify: (msg: string) => void;
}

const CATEGORIES: Array<LocatorCategory | 'All'> = [
  'All',
  'Veterinary Clinic',
  'Pet Hotel',
  'Adoption Center',
  'Pet Cremation',
  'Pet Cemetery',
  'Pet Store',
  'Pet Accessories Shop',
];

export const LocatorSection: React.FC<LocatorSectionProps> = ({
  places,
  reviews,
  savedPlaceIds,
  activeCategory,
  activeCity,
  only24Hours,
  userCoords,
  gpsAccuracyMeters = null,
  gpsLocating = false,
  user,
  sellers,
  onCategoryChange,
  onCityChange,
  onToggle24Hours,
  onUseMyLocation,
  onSetUserCoords,
  onToggleSavePlace,
  onOpenPlaceReview,
  onOpenAuth,
  onSellerUpdateLocation,
  onAdminSavePlace,
  onNotify,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isPinningMySpot, setIsPinningMySpot] = useState(false);
  const [addressQuery, setAddressQuery] = useState('');
  const [addressSearching, setAddressSearching] = useState(false);
  const [pinnedPlaceLabel, setPinnedPlaceLabel] = useState<string | null>(null);
  const [discoveredPlaces, setDiscoveredPlaces] = useState<Place[]>([]);
  const [discoveringNearby, setDiscoveringNearby] = useState(false);
  const lastScannedRef = useRef<{ lat: number; lng: number } | null>(null);
  const isPinningRef = useRef(false);
  const onSetUserCoordsRef = useRef(onSetUserCoords);
  const onNotifyRef = useRef(onNotify);
  const prevUserCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    isPinningRef.current = isPinningMySpot;
  }, [isPinningMySpot]);

  useEffect(() => {
    onSetUserCoordsRef.current = onSetUserCoords;
  }, [onSetUserCoords]);

  useEffect(() => {
    onNotifyRef.current = onNotify;
  }, [onNotify]);

  // Add Location Modal State (for Seller & Admin)
  const [showAddLocationModal, setShowAddLocationModal] = useState(false);
  const [locPlaceId, setLocPlaceId] = useState<string | undefined>(undefined);
  const [locSellerId, setLocSellerId] = useState<string>('');
  const [locName, setLocName] = useState('');
  const [locCategory, setLocCategory] =
    useState<LocatorCategory>('Veterinary Clinic');
  const [locCity, setLocCity] = useState('Manila');
  const [locAddress, setLocAddress] = useState('');
  const [locPhone, setLocPhone] = useState('+63 917 800 1234');
  const [locHours, setLocHours] = useState('9:00 AM – 8:00 PM');
  const [loc24Hours, setLoc24Hours] = useState(false);
  const [locLat, setLocLat] = useState('14.5995');
  const [locLng, setLocLng] = useState('120.9842');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);

  const currentSeller = useMemo(() => {
    if (!user || user.role !== 'seller') return undefined;
    return sellers.find((s) => s.id === user.sellerId) || sellers[0];
  }, [user, sellers]);

  const handleOpenAddLocation = () => {
    if (!user || (user.role !== 'seller' && user.role !== 'admin')) {
      onNotify('Sign in as a Seller or Admin to add a location on the map.');
      onOpenAuth();
      return;
    }

    if (user.role === 'seller' && currentSeller) {
      if (currentSeller.status === 'rejected') {
        onNotify('Rejected business accounts cannot publish map locations.');
        return;
      }
      const existing = places.find((p) => p.sellerId === currentSeller.id);
      const fallbackCoords = getCityCoordinates(currentSeller.city);
      setLocPlaceId(existing?.id);
      setLocSellerId(currentSeller.id);
      setLocName(existing?.name || currentSeller.businessName);
      setLocCategory(existing?.category || currentSeller.category);
      setLocCity(existing?.city || currentSeller.city);
      setLocAddress(
        existing?.address || `${currentSeller.city}, Philippines`
      );
      setLocPhone(existing?.phone || '+63 917 800 1234');
      setLocHours(existing?.hoursLabel || '9:00 AM – 8:00 PM');
      setLoc24Hours(existing?.is24Hours || false);
      setLocLat(String(existing?.lat ?? fallbackCoords.lat));
      setLocLng(String(existing?.lng ?? fallbackCoords.lng));
      setShowAddLocationModal(true);
      return;
    }

    // Admin adding a new map location
    const defaultCity = activeCity !== 'All' ? activeCity : 'Manila';
    const defaultCoords = getCityCoordinates(defaultCity);
    setLocPlaceId(undefined);
    setLocSellerId('');
    setLocName('');
    setLocCategory(
      activeCategory !== 'All' ? activeCategory : 'Veterinary Clinic'
    );
    setLocCity(defaultCity);
    setLocAddress('');
    setLocPhone('+63 917 800 1234');
    setLocHours('9:00 AM – 8:00 PM');
    setLoc24Hours(false);
    setLocLat(String(defaultCoords.lat));
    setLocLng(String(defaultCoords.lng));
    setShowAddLocationModal(true);
  };

  const handleUseModalGps = () => {
    if (!navigator.geolocation) {
      const c = getCityCoordinates(locCity);
      setLocLat(String(c.lat));
      setLocLng(String(c.lng));
      onNotify('Browser GPS unavailable — pinned to your selected city.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocLat(pos.coords.latitude.toFixed(5));
        setLocLng(pos.coords.longitude.toFixed(5));
        setGpsLoading(false);
        onNotify('GPS pin dropped at your current location! Drag pin to fine-tune.');
      },
      () => {
        const c = getCityCoordinates(locCity);
        setLocLat(String(c.lat));
        setLocLng(String(c.lng));
        setGpsLoading(false);
        onNotify(`GPS permission declined — pinned near ${locCity}. Drag pin to adjust!`);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSubmitLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLocation(true);
    try {
      const parsedLat = Number(locLat);
      const parsedLng = Number(locLng);
      const fallback = getCityCoordinates(locCity);
      const lat = Number.isFinite(parsedLat) ? parsedLat : fallback.lat;
      const lng = Number.isFinite(parsedLng) ? parsedLng : fallback.lng;
      const cleanCity = locCity.trim() || 'Manila';

      if (user?.role === 'seller' && currentSeller) {
        await onSellerUpdateLocation({
          sellerId: currentSeller.id,
          category: locCategory,
          city: cleanCity,
          address: locAddress.trim() || `${cleanCity}, Philippines`,
          phone: locPhone.trim() || '+63 917 800 1234',
          hoursLabel: loc24Hours ? 'Open 24 Hours' : locHours.trim() || '9:00 AM – 8:00 PM',
          is24Hours: loc24Hours,
          lat,
          lng,
        });
      } else if (user?.role === 'admin') {
        await onAdminSavePlace({
          id: locPlaceId,
          name: locName.trim(),
          category: locCategory,
          city: cleanCity,
          address: locAddress.trim() || `${cleanCity}, Philippines`,
          phone: locPhone.trim() || '+63 917 800 1234',
          hoursLabel: loc24Hours ? 'Open 24 Hours' : locHours.trim() || '9:00 AM – 8:00 PM',
          is24Hours: loc24Hours,
          lat,
          lng,
          sellerId: locSellerId || undefined,
        });
      }

      onCityChange('All');
      onCategoryChange('All');
      onToggle24Hours(false);
      setShowAddLocationModal(false);
    } finally {
      setSavingLocation(false);
    }
  };

  const handleFindMyAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = addressQuery.trim();
    if (!q) return;

    setAddressSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=ph&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const results = (await res.json()) as Array<{
          lat: string;
          lon: string;
          display_name: string;
        }>;
        if (results.length > 0) {
          const hit = results[0];
          const lat = Number(Number(hit.lat).toFixed(5));
          const lng = Number(Number(hit.lon).toFixed(5));
          const shortLabel = hit.display_name.split(',').slice(0, 2).join(', ');
          setSelectedPlaceId(null);
          setIsPinningMySpot(false);
          setPinnedPlaceLabel(shortLabel);
          onSetUserCoords({ lat, lng });
          onNotify(`Pinned near ${shortLabel}! Drag the pin if needed.`);
          return;
        }
      }
      const fallback = getCityCoordinates(q);
      setSelectedPlaceId(null);
      setPinnedPlaceLabel(q);
      onSetUserCoords(fallback);
      onNotify(`Jumped near ${q}. Tap or drag the pin for your exact street!`);
    } catch {
      const fallback = getCityCoordinates(q);
      setSelectedPlaceId(null);
      setPinnedPlaceLabel(q);
      onSetUserCoords(fallback);
      onNotify(`Jumped near ${q}. Tap or drag the pin for your exact street!`);
    } finally {
      setAddressSearching(false);
    }
  };

  const scanNearbyOpenStreetMap = async (
    lat: number,
    lng: number,
    silent = false
  ) => {
    setDiscoveringNearby(true);
    try {
      const query = `[out:json][timeout:10];(node["amenity"="veterinary"](around:12000,${lat},${lng});way["amenity"="veterinary"](around:12000,${lat},${lng});node["shop"~"pet|pet_grooming"](around:12000,${lat},${lng});way["shop"~"pet|pet_grooming"](around:12000,${lat},${lng});node["amenity"~"animal_boarding|animal_shelter"](around:12000,${lat},${lng});way["amenity"~"animal_boarding|animal_shelter"](around:12000,${lat},${lng}););out center 25;`;
      const res = await fetch(
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`
      );
      if (!res.ok) throw new Error('Overpass unavailable');
      const json = (await res.json()) as {
        elements?: Array<{
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      const elements = json.elements || [];
      const mapped: Place[] = [];
      const seenNames = new Set<string>(
        places.map((p) => p.name.toLowerCase().trim())
      );

      for (const el of elements) {
        const tags = el.tags || {};
        const name = tags.name?.trim();
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (!name || elLat === undefined || elLng === undefined) continue;
        if (seenNames.has(name.toLowerCase())) continue;
        seenNames.add(name.toLowerCase());

        let category: LocatorCategory = 'Pet Store';
        if (tags.amenity === 'veterinary') {
          category = 'Veterinary Clinic';
        } else if (tags.amenity === 'animal_boarding') {
          category = 'Pet Hotel';
        } else if (tags.amenity === 'animal_shelter') {
          category = 'Adoption Center';
        } else if (tags.shop === 'pet_grooming') {
          category = 'Pet Accessories Shop';
        }

        const addressParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:barangay'] || tags['addr:quarter'],
          tags['addr:city'] || tags['addr:municipality'] || tags['addr:province'],
        ].filter(Boolean);

        const cityLabel =
          tags['addr:city'] ||
          tags['addr:municipality'] ||
          (activeCity !== 'All' ? activeCity : 'Nearby Area');

        const is24 =
          tags.opening_hours === '24/7' ||
          name.toLowerCase().includes('24');

        mapped.push({
          id: `osm-${el.id}`,
          name,
          category,
          city: cityLabel,
          address:
            addressParts.length > 0
              ? addressParts.join(', ')
              : `${cityLabel}, Philippines (OpenStreetMap)`,
          lat: Number(elLat.toFixed(5)),
          lng: Number(elLng.toFixed(5)),
          phone: tags.phone || tags['contact:phone'] || '+63 2 8000 0000',
          rating: 4.7,
          reviewCount: 12,
          isOpen: true,
          is24Hours: is24,
          hoursLabel: is24
            ? 'Open 24 Hours'
            : tags.opening_hours || 'Tap Directions for hours',
        });
      }

      lastScannedRef.current = { lat, lng };
      setDiscoveredPlaces(mapped);
      if (!silent) {
        onNotify(
          mapped.length > 0
            ? `Found ${mapped.length} real nearby pet places on OpenStreetMap!`
            : 'No extra OpenStreetMap pet tags within 12 km — showing Adopt Me directory.'
        );
      }
    } catch {
      if (!silent) {
        onNotify('Live OpenStreetMap lookup is busy — showing Adopt Me Philippines directory.');
      }
    } finally {
      setDiscoveringNearby(false);
    }
  };

  // Automatically scan real nearby pet spots whenever user sets their pin or picks a city
  useEffect(() => {
    const target = userCoords
      ? userCoords
      : activeCity !== 'All'
        ? getCityCoordinates(activeCity)
        : null;
    if (!target) return;
    const prev = lastScannedRef.current;
    if (
      prev &&
      calculateDistanceKm(prev.lat, prev.lng, target.lat, target.lng) < 1.5
    ) {
      return;
    }
    scanNearbyOpenStreetMap(target.lat, target.lng, true);
  }, [userCoords, activeCity]);

  const availableCities = useMemo(() => {
    const citySet = new Set<string>([
      ...places.map((p) => p.city),
      ...PHILIPPINE_CITIES,
    ]);
    if (activeCity !== 'All' && activeCity.trim()) {
      citySet.add(activeCity.trim());
    }
    return ['All', ...Array.from(citySet).sort((a, b) => a.localeCompare(b))];
  }, [places, activeCity]);

  const referencePoint = useMemo(() => {
    if (userCoords) return userCoords;
    if (activeCity !== 'All') {
      return getCityCoordinates(activeCity);
    }
    return PHILIPPINES_CENTER;
  }, [userCoords, activeCity]);

  const filteredPlaces = useMemo(() => {
    const combined = [...places, ...discoveredPlaces];
    return combined
      .filter((place) => {
        if (activeCategory !== 'All' && place.category !== activeCategory) {
          return false;
        }
        if (activeCity !== 'All') {
          const isNearbyDiscovered =
            place.id.startsWith('osm-') &&
            calculateDistanceKm(
              referencePoint.lat,
              referencePoint.lng,
              place.lat,
              place.lng
            ) <= 20;
          if (
            !isNearbyDiscovered &&
            !place.city.toLowerCase().includes(activeCity.toLowerCase())
          ) {
            return false;
          }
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
  }, [
    places,
    discoveredPlaces,
    activeCategory,
    activeCity,
    only24Hours,
    referencePoint,
  ]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [referencePoint.lat, referencePoint.lng],
      zoom: activeCity === 'All' && !userCoords ? 5 : 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!isPinningRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      setSelectedPlaceId(null);
      setIsPinningMySpot(false);
      setPinnedPlaceLabel(null);
      onSetUserCoordsRef.current({ lat, lng });
      onNotifyRef.current('Pinned your exact location! Nearby places updated.');
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Clear selected place whenever userCoords updates so the map centers on the user
  useEffect(() => {
    const prev = prevUserCoordsRef.current;
    if (
      userCoords &&
      (!prev ||
        Math.abs(prev.lat - userCoords.lat) > 0.00001 ||
        Math.abs(prev.lng - userCoords.lng) > 0.00001)
    ) {
      setSelectedPlaceId(null);
    }
    prevUserCoordsRef.current = userCoords;
  }, [userCoords]);

  // Update markers & map bounds whenever filtered places or reference point changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userCoords || activeCity !== 'All') {
      const refIcon = L.divIcon({
        className: 'adopt-me-ref-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:rgba(236,72,153,0.25);cursor:grab;"><div style="width:16px;height:16px;border-radius:9999px;background:linear-gradient(135deg,#ec4899,#7c3aed);border:3px solid #ffffff;box-shadow:0 2px 10px rgba(124,58,237,0.65);"></div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const userMarker = L.marker([referencePoint.lat, referencePoint.lng], {
        icon: refIcon,
        draggable: true,
        zIndexOffset: 1000,
      })
        .bindPopup(
          userCoords
            ? '<strong>You are here</strong><br/><span style="font-size:11px;">Drag this pin or search your street/barangay below</span>'
            : `${activeCity} Center (drag to adjust)`
        )
        .on('dragend', () => {
          const pos = userMarker.getLatLng();
          setPinnedPlaceLabel(null);
          onSetUserCoordsRef.current({
            lat: Number(pos.lat.toFixed(5)),
            lng: Number(pos.lng.toFixed(5)),
          });
          onNotifyRef.current('Updated your pinned location on the map!');
        });
      userMarker.addTo(layer);
    }

    filteredPlaces.forEach((place) => {
      const isSelected = place.id === selectedPlaceId;
      const pinSize = isSelected ? 34 : 28;
      const pinColor = place.is24Hours ? '#e11d48' : '#ec4899';
      const icon = L.divIcon({
        className: 'adopt-me-place-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${pinSize}px;height:${pinSize}px;border-radius:9999px;background:${pinColor};color:#fff;font-weight:700;font-size:12px;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(236,72,153,0.45);">${
          place.is24Hours ? '24' : '🐾'
        }</div>`,
        iconSize: [pinSize, pinSize],
        iconAnchor: [pinSize / 2, pinSize / 2],
      });

      const marker = L.marker([place.lat, place.lng], { icon })
        .bindPopup(
          `<strong>${place.name}</strong><br/><span style="font-size:12px;">${place.category} · ${place.hoursLabel}</span>`
        )
        .on('click', () => setSelectedPlaceId(place.id));

      marker.addTo(layer);
    });

    const selectedTarget = filteredPlaces.find((p) => p.id === selectedPlaceId);
    if (selectedTarget) {
      map.setView([selectedTarget.lat, selectedTarget.lng], 13, {
        animate: true,
      });
    } else if (userCoords) {
      map.setView([userCoords.lat, userCoords.lng], 14, {
        animate: true,
      });
    } else if (activeCity === 'All') {
      map.setView([PHILIPPINES_CENTER.lat, PHILIPPINES_CENTER.lng], 5, {
        animate: true,
      });
    } else if (filteredPlaces.length > 0) {
      map.setView([filteredPlaces[0].lat, filteredPlaces[0].lng], 12, {
        animate: true,
      });
    } else {
      map.setView([referencePoint.lat, referencePoint.lng], 11);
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
            <p className="mt-1 text-sm text-slate-800/85 dark:text-purple-100/85">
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
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city === 'All' ? 'All Philippines' : city}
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
              disabled={gpsLocating}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-purple-200 bg-white px-4 text-xs font-semibold text-purple-700 hover:border-pink-400 transition-colors disabled:opacity-60 dark:border-purple-800 dark:bg-[#1B152A] dark:text-purple-300 whitespace-nowrap"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>
                {gpsLocating
                  ? 'Locating...'
                  : userCoords
                    ? 'GPS Active'
                    : 'Use GPS'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddLocation}
              title="For Sellers and Admins to add or update a location on the map"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>
                {user?.role === 'seller'
                  ? 'Set Business Location'
                  : 'Add Location'}
              </span>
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
          <div
            className={`lg:col-span-7 overflow-hidden rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 shadow-sm dark:border-purple-800/60 dark:bg-[#221138] ${
              isPinningMySpot ? 'pin-mode-map ring-2 ring-pink-500/70' : ''
            }`}
          >
            <div
              ref={mapContainerRef}
              className="h-[380px] w-full sm:h-[420px]"
              aria-label="Interactive pet services map"
            />
            <div className="space-y-2.5 border-t border-purple-200/80 bg-gradient-to-r from-[#F9ECFF] via-[#FFEBF6] to-[#F4E6FF] px-4 py-3 text-xs dark:border-purple-800/60 dark:from-[#26123E] dark:via-[#321242] dark:to-[#221038]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-700 dark:text-purple-100">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-pink-500" />
                  {isPinningMySpot ? (
                    <span className="font-semibold text-pink-600 dark:text-pink-300">
                      Tap anywhere on the map to pin where you are!
                    </span>
                  ) : userCoords ? (
                    <span>
                      {pinnedPlaceLabel ? (
                        <>
                          Pinned at{' '}
                          <strong className="text-purple-800 dark:text-purple-200">
                            {pinnedPlaceLabel}
                          </strong>
                        </>
                      ) : gpsAccuracyMeters && gpsAccuracyMeters > 1500 ? (
                        <span className="font-medium text-amber-700 dark:text-amber-300">
                          Network estimate (±{Math.max(1, Math.round(gpsAccuracyMeters / 1000))} km) — search your barangay below or drag pin
                        </span>
                      ) : (
                        <>
                          Pinned at{' '}
                          <span className="font-mono-tabular font-semibold text-purple-700 dark:text-purple-300">
                            {userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}
                          </span>
                          {gpsAccuracyMeters ? ` (±${gpsAccuracyMeters} m)` : ''} · drag pin to adjust
                        </>
                      )}
                    </span>
                  ) : (
                    <span>
                      Search your street/barangay below or tap Pin Where I Am.
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={discoveringNearby}
                    onClick={() => {
                      const target =
                        userCoords ||
                        (activeCity !== 'All'
                          ? getCityCoordinates(activeCity)
                          : { lat: 14.5995, lng: 120.9842 });
                      scanNearbyOpenStreetMap(target.lat, target.lng, false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-purple-300 bg-white px-3 py-1 text-[11px] font-semibold text-purple-700 hover:border-pink-400 disabled:opacity-60 dark:border-purple-700 dark:bg-[#1B152A] dark:text-purple-200"
                  >
                    <Radar className="h-3 w-3 text-pink-500" />
                    <span>
                      {discoveringNearby
                        ? 'Scanning Nearby...'
                        : 'Locate Nearby Places'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPinningMySpot((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                      isPinningMySpot
                        ? 'bg-pink-600 text-white shadow-sm'
                        : 'border border-purple-300 bg-white text-purple-700 hover:border-pink-400 dark:border-purple-700 dark:bg-[#1B152A] dark:text-purple-200'
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>{isPinningMySpot ? 'Cancel Pinning' : 'Pin Where I Am'}</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleFindMyAddress} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-500" />
                  <input
                    type="text"
                    value={addressQuery}
                    onChange={(e) => setAddressQuery(e.target.value)}
                    placeholder="GPS off? Type your barangay, street, or city (e.g., Lahug Cebu, Poblacion Makati)..."
                    aria-label="Search your street, barangay, or city in the Philippines"
                    className="h-8 w-full rounded-full border border-purple-200 bg-white/95 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none dark:border-purple-700 dark:bg-[#1B152A] dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addressSearching || !addressQuery.trim()}
                  className="inline-flex h-8 shrink-0 items-center rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-3.5 text-[11px] font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                >
                  {addressSearching ? 'Finding...' : 'Go to My Spot'}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-5 flex max-h-[460px] flex-col gap-3 overflow-y-auto pr-1">
            {filteredPlaces.length === 0 ? (
              <div className="rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 p-8 text-center dark:border-purple-800/60 dark:bg-[#221138]">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No pet places matched this filter.
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Try switching to All Philippines or clearing the 24-hour filter.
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
                          {place.id.startsWith('osm-') ? ' · Live Map' : ''}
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

      {/* Add / Update Location Modal for Seller & Admin */}
      {showAddLocationModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmitLocation}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-purple-200 bg-gradient-to-br from-[#FBF7FF] via-white to-[#FFF3F9] p-6 shadow-2xl dark:border-purple-900 dark:from-[#1B152A] dark:via-[#1F1730] dark:to-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setShowAddLocationModal(false)}
              aria-label="Close add location modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 hover:text-pink-600 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-300">
              <MapPin className="h-4 w-4 text-pink-500" />
              <span>
                {user?.role === 'admin'
                  ? 'Admin Map Pin Manager'
                  : 'Seller Business Pin'}
              </span>
            </div>

            <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              {user?.role === 'seller'
                ? 'Set Your Business Location'
                : 'Add Pet Care Location'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pin a clinic, pet hotel, shelter, store, or pet cemetery anywhere in the Philippines.
            </p>

            <div className="mt-4 space-y-3">
              {user?.role === 'admin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Link to Seller (Optional)
                  </label>
                  <select
                    value={locSellerId}
                    onChange={(e) => {
                      const sid = e.target.value;
                      setLocSellerId(sid);
                      const picked = sellers.find((s) => s.id === sid);
                      if (picked) {
                        setLocName(picked.businessName);
                        setLocCategory(picked.category);
                        setLocCity(picked.city);
                        const coords = getCityCoordinates(picked.city);
                        setLocLat(String(coords.lat));
                        setLocLng(String(coords.lng));
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  >
                    <option value="">Standalone Map Location</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.businessName} ({s.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Place / Business Name
                </label>
                <input
                  type="text"
                  required
                  readOnly={user?.role === 'seller'}
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="e.g., Rainbow Bridge Pet Memorial Garden"
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none read-only:opacity-75 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Category
                  </label>
                  <select
                    value={locCategory}
                    onChange={(e) =>
                      setLocCategory(e.target.value as LocatorCategory)
                    }
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    City / Municipality (Philippines)
                  </label>
                  <input
                    type="text"
                    required
                    list="locator-ph-cities"
                    value={locCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setLocCity(nextCity);
                      const coords = getCityCoordinates(nextCity);
                      setLocLat(String(coords.lat));
                      setLocLng(String(coords.lng));
                    }}
                    placeholder="Any city or province in PH"
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                  <datalist id="locator-ph-cities">
                    {PHILIPPINE_CITIES.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Street Address / Landmark
                </label>
                <input
                  type="text"
                  required
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="Unit, Street, Barangay, City"
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    required
                    value={locPhone}
                    onChange={(e) => setLocPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Operating Hours
                  </label>
                  <input
                    type="text"
                    disabled={loc24Hours}
                    value={loc24Hours ? 'Open 24 Hours' : locHours}
                    onChange={(e) => setLocHours(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none disabled:opacity-60 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={loc24Hours}
                  onChange={(e) => setLoc24Hours(e.target.checked)}
                  className="h-4 w-4 rounded border-purple-300 text-pink-600 focus:ring-pink-500"
                />
                <span>Open 24 Hours (Emergency Service)</span>
              </label>

              <LocationPinPicker
                lat={Number(locLat) || getCityCoordinates(locCity).lat}
                lng={Number(locLng) || getCityCoordinates(locCity).lng}
                gpsLoading={gpsLoading}
                onUseGps={handleUseModalGps}
                onChange={({ lat, lng }) => {
                  setLocLat(String(lat));
                  setLocLng(String(lng));
                }}
              />
            </div>

            <button
              type="submit"
              disabled={savingLocation}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
            >
              {savingLocation
                ? 'Saving Location...'
                : user?.role === 'seller'
                  ? 'Save Business Location'
                  : 'Pin Location on Map'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
