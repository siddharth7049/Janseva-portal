import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Search, Loader2, MapPin } from 'lucide-react';

interface WardMapPickerProps {
  latitude: number | null;
  longitude: number | null;
  ward: string;
  onChange: (latitude: number, longitude: number, ward: string, pincode?: string) => void;
}

const DEFAULT_CENTER: L.LatLngExpression = [13.1007, 77.5963]; // Yelahanka, Bengaluru

async function reverseGeocodeWard(
  lat: number,
  lng: number
): Promise<{ wardLabel: string; postcode: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=15`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return { wardLabel: 'Bengaluru Urban', postcode: '' };
    const data = await res.json();
    const addr = data?.address || {};
    const locality =
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.town ||
      addr.village ||
      addr.county ||
      addr.city;
    const rawPostcode = (addr.postcode || '').replace(/\D/g, '').slice(0, 6);
    const wardLabel = locality
      ? `${locality}${rawPostcode ? ` (${rawPostcode})` : ''}`
      : 'Bengaluru Urban';
    return { wardLabel, postcode: rawPostcode };
  } catch {
    return { wardLabel: 'Bengaluru Urban', postcode: '' };
  }
}

export default function WardMapPicker({ latitude, longitude, ward, onChange }: WardMapPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const onChangeRef = useRef(onChange);

  const [pinCode, setPinCode] = useState('');
  const [detectingGps, setDetectingGps] = useState(false);
  const [searchingPin, setSearchingPin] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const initialCenter: L.LatLngExpression =
      latitude !== null && longitude !== null ? [latitude, longitude] : DEFAULT_CENTER;

    const map = L.map(mapRef.current, { zoomControl: false }).setView(initialCenter, 14);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const handleMapClick = async (event: L.LeafletMouseEvent) => {
      const { lat, lng } = event.latlng;
      setStatusMsg('Resolving clicked location...');
      onChangeRef.current(lat, lng, ward || 'Locating ward...');
      const { wardLabel, postcode } = await reverseGeocodeWard(lat, lng);
      if (postcode) setPinCode(postcode);
      onChangeRef.current(lat, lng, wardLabel, postcode || undefined);
      setStatusMsg(`Pin placed at ${wardLabel}`);
    };

    map.on('click', handleMapClick);
    mapInstanceRef.current = map;

    const invalidate = () => map.invalidateSize();
    setTimeout(invalidate, 150);
    setTimeout(invalidate, 450);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || latitude === null || longitude === null) return;

    markerRef.current?.remove();
    markerRef.current = L.circleMarker([latitude, longitude], {
      radius: 8,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#C2410C',
      fillOpacity: 1,
    }).addTo(map);

    map.setView([latitude, longitude], Math.max(map.getZoom(), 15), { animate: true });
  }, [latitude, longitude]);

  const handleAutoDetectGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg('Browser geolocation is not supported. Use PIN code instead.');
      return;
    }

    setDetectingGps(true);
    setStatusMsg('Detecting your current GPS location...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy);
        const { wardLabel, postcode } = await reverseGeocodeWard(lat, lng);
        if (postcode) setPinCode(postcode);
        onChangeRef.current(lat, lng, wardLabel, postcode || undefined);
        setStatusMsg(`Detected via GPS (~${accuracy}m accuracy): ${wardLabel}`);
        setDetectingGps(false);
      },
      (err) => {
        setDetectingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setStatusMsg('Location permission blocked. Please allow location or enter a PIN code.');
        } else {
          setStatusMsg('Could not get GPS fix. Enter your 6-digit PIN code below.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handlePinCodeSearch = async () => {
    const cleaned = pinCode.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setStatusMsg('Enter a valid 6-digit Indian PIN code (e.g., 560064).');
      return;
    }

    setSearchingPin(true);
    setStatusMsg(`Locating PIN code ${cleaned}...`);

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&postalcode=${cleaned}&country=India&addressdetails=1&limit=1`,
        { headers: { Accept: 'application/json' } }
      );
      const results = await res.json();

      if (!Array.isArray(results) || results.length === 0) {
        setStatusMsg(`No map coordinates found for PIN code ${cleaned}.`);
        setSearchingPin(false);
        return;
      }

      const best = results[0];
      const lat = parseFloat(best.lat);
      const lng = parseFloat(best.lon);
      const addr = best.address || {};
      const areaName =
        addr.suburb ||
        addr.city_district ||
        addr.town ||
        addr.county ||
        addr.city ||
        `PIN ${cleaned}`;
      const formattedWard = `${areaName} (${cleaned})`;

      onChangeRef.current(lat, lng, formattedWard, cleaned);
      setStatusMsg(`Moved map to ${formattedWard}. Click map to fine-tune exact spot.`);
    } catch {
      setStatusMsg('Network error while looking up PIN code. Try again.');
    } finally {
      setSearchingPin(false);
    }
  };

  return (
    <div>
      {/* Interactive Map Canvas */}
      <div
        ref={mapRef}
        style={{
          height: '240px',
          width: '100%',
          borderRadius: '10px',
          overflow: 'hidden',
          border: '1px solid #D6D3D1',
        }}
      />

      {/* Footer Coordinate & Ward Readout */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '12px',
          marginTop: '8px',
          marginBottom: '12px',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px',
          color: '#78716C',
        }}
      >
        <span>
          WARD / AREA: <strong style={{ color: '#1C1917' }}>{ward || 'Click map, GPS, or PIN'}</strong>
        </span>
        <span>
          {latitude !== null && longitude !== null
            ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
            : 'No pin selected'}
        </span>
      </div>

      {/* Dual Location Controls Below Map: GPS Auto-Detect + PIN Code Lookup */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <button
          type="button"
          onClick={handleAutoDetectGps}
          disabled={detectingGps}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 13px',
            borderRadius: '8px',
            border: '1px solid #C2410C',
            background: '#FFF7ED',
            color: '#C2410C',
            fontSize: '12px',
            fontWeight: 600,
            fontFamily: 'Inter, sans-serif',
            cursor: detectingGps ? 'wait' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {detectingGps ? <Loader2 size={13} className="animate-spin" /> : <Crosshair size={13} />}
          {detectingGps ? 'Detecting...' : 'Auto-Detect My Location'}
        </button>

        <div
          style={{
            display: 'flex',
            flex: 1,
            minWidth: '200px',
            gap: '6px',
          }}
        >
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pinCode}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '');
              setPinCode(val);
              if (latitude !== null && longitude !== null) {
                onChangeRef.current(latitude, longitude, ward, val);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handlePinCodeSearch();
              }
            }}
            placeholder="Enter 6-digit PIN (e.g. 560064)"
            style={{
              flex: 1,
              padding: '9px 10px',
              borderRadius: '8px',
              border: '1px solid #D6D3D1',
              background: '#FFFFFF',
              color: '#1C1917',
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={handlePinCodeSearch}
            disabled={searchingPin}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '9px 13px',
              borderRadius: '8px',
              border: 'none',
              background: '#1C1917',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 600,
              fontFamily: 'Inter, sans-serif',
              cursor: searchingPin ? 'wait' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {searchingPin ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
            Locate PIN
          </button>
        </div>
      </div>

      {statusMsg && (
        <p
          style={{
            fontSize: '11.5px',
            color: '#57534E',
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <MapPin size={12} color="#C2410C" /> {statusMsg}
        </p>
      )}
    </div>
  );
}
