import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Navigation,
  MapPin,
  Truck,
  Clock,
  CheckCircle2,
  Radio,
  Compass,
  ExternalLink,
  Sprout,
  ShoppingBag,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../common/Button';
import { AuthUser } from '../../lib/api';

interface Coords {
  lat: number;
  lng: number;
  label: string;
}

interface Shipment {
  id: string;
  item: string;
  farmerName: string;
  buyerArea: string;
  origin: Coords;
  destination: Coords;
  progress: number; // 0 to 1
  status: 'harvested' | 'dispatched' | 'in_transit' | 'arriving';
  vehicle: string;
  driverPhone: string;
  etaMinutes: number;
}

const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'RN-TRK-2048',
    item: 'Organic Sona Masoori Rice (25 kg) & Tomatoes',
    farmerName: 'Ramesh Kumar • Medak Farm',
    buyerArea: 'Jubilee Hills, Hyderabad',
    origin: { lat: 18.0453, lng: 78.2608, label: 'Medak Organic Farm' },
    destination: { lat: 17.4326, lng: 78.4071, label: 'Jubilee Hills, Hyderabad' },
    progress: 0.68,
    status: 'in_transit',
    vehicle: 'TS-15-UB-4821 (EV Mini Truck)',
    driverPhone: '+91 98480 11223',
    etaMinutes: 28,
  },
  {
    id: 'RN-TRK-2051',
    item: 'Fresh Palak, Country Greens & Mangoes',
    farmerName: 'Lakshmi Devi • Zaheerabad',
    buyerArea: 'Gachibowli, Hyderabad',
    origin: { lat: 17.6815, lng: 77.6074, label: 'Zaheerabad Collective' },
    destination: { lat: 17.4401, lng: 78.3489, label: 'Gachibowli, Hyderabad' },
    progress: 0.86,
    status: 'arriving',
    vehicle: 'TS-07-UC-9034 (Cold Van)',
    driverPhone: '+91 97012 33445',
    etaMinutes: 12,
  },
  {
    id: 'RN-TRK-2055',
    item: 'Native Millets & Lakadong Turmeric',
    farmerName: 'Venkat Rao • Siddipet',
    buyerArea: 'Secunderabad Hub',
    origin: { lat: 18.1019, lng: 78.852, label: 'Siddipet Millet Farm' },
    destination: { lat: 17.4399, lng: 78.4983, label: 'Secunderabad Hub' },
    progress: 0.35,
    status: 'dispatched',
    vehicle: 'TS-36-TA-1190 (Agri Express)',
    driverPhone: '+91 99123 77889',
    etaMinutes: 54,
  },
];

function haversineKm(a: Coords, b: Coords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

interface LiveGpsTrackerProps {
  currentUser?: AuthUser | null;
}

export const LiveGpsTracker: React.FC<LiveGpsTrackerProps> = ({ currentUser }) => {
  const [shipments, setShipments] = useState<Shipment[]>(INITIAL_SHIPMENTS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_SHIPMENTS[0].id);
  const [viewRole, setViewRole] = useState<'incoming' | 'outgoing'>(
    currentUser?.role === 'farmer' || currentUser?.role === 'supplier' ? 'outgoing' : 'incoming'
  );

  // Real browser GPS state
  const [myCoords, setMyCoords] = useState<Coords | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'active' | 'denied'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  // Sync default tab if user logs in as farmer/supplier
  useEffect(() => {
    if (currentUser?.role === 'farmer' || currentUser?.role === 'supplier') {
      setViewRole('outgoing');
    } else if (currentUser?.role === 'consumer') {
      setViewRole('incoming');
    }
  }, [currentUser?.role]);

  // Subtle live simulation tick so vehicle moves & ETA updates in real time
  useEffect(() => {
    const interval = setInterval(() => {
      setShipments((prev) =>
        prev.map((s) => {
          const nextProgress = s.progress >= 0.98 ? 0.25 : +(s.progress + 0.008).toFixed(3);
          const nextEta = Math.max(2, Math.round((1 - nextProgress) * 85));
          const nextStatus: Shipment['status'] =
            nextProgress > 0.8
              ? 'arriving'
              : nextProgress > 0.45
                ? 'in_transit'
                : nextProgress > 0.15
                  ? 'dispatched'
                  : 'harvested';
          return {
            ...s,
            progress: nextProgress,
            etaMinutes: nextEta,
            status: nextStatus,
          };
        })
      );
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  const selectedShipment = useMemo(
    () => shipments.find((s) => s.id === selectedId) || shipments[0],
    [shipments, selectedId]
  );

  // Current interpolated vehicle GPS coordinates
  const liveVehicleCoords: Coords = useMemo(() => {
    const { origin, destination, progress } = selectedShipment;
    return {
      lat: +(origin.lat + (destination.lat - origin.lat) * progress).toFixed(4),
      lng: +(origin.lng + (destination.lng - origin.lng) * progress).toFixed(4),
      label: 'Live Delivery Vehicle',
    };
  }, [selectedShipment]);

  // Effective destination if user shared their real GPS in incoming mode
  const effectiveDestination =
    viewRole === 'incoming' && myCoords ? myCoords : selectedShipment.destination;

  const remainingKm = useMemo(
    () => haversineKm(liveVehicleCoords, effectiveDestination).toFixed(1),
    [liveVehicleCoords, effectiveDestination]
  );

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setGpsStatus('locating');
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyCoords({
          lat: +pos.coords.latitude.toFixed(4),
          lng: +pos.coords.longitude.toFixed(4),
          label: 'Your Live GPS Location',
        });
        setGpsStatus('active');
      },
      (err) => {
        setGpsStatus('denied');
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Using default Hyderabad hub coordinates.'
            : 'Unable to fetch GPS signal. Using default route coordinates.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${liveVehicleCoords.lat},${liveVehicleCoords.lng}&destination=${effectiveDestination.lat},${effectiveDestination.lng}&travelmode=driving`;

  const steps = [
    { key: 'harvested', label: 'Harvested at Farm', done: true },
    { key: 'dispatched', label: 'Dispatched', done: selectedShipment.progress >= 0.2 },
    { key: 'in_transit', label: 'On the Way', done: selectedShipment.progress >= 0.45 },
    { key: 'arriving', label: 'Arriving Soon', done: selectedShipment.progress >= 0.8 },
  ];

  return (
    <section
      id="live-gps"
      className="py-16 sm:py-24 relative overflow-hidden bg-gradient-to-b from-[#0C261D] via-[#12372A] to-[#0A1F17] text-[#F8F5EC]"
    >
      {/* Subtle radar rings background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-[#65A30D]/15" />
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[780px] h-[780px] rounded-full border border-[#E5A83B]/10" />
        <div className="absolute -top-24 right-0 w-96 h-96 bg-[#2E7D32]/25 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#65A30D]/20 border border-[#65A30D]/40 text-[#A3E635] text-xs font-bold uppercase tracking-wider mb-3">
              <span className="w-2 h-2 rounded-full bg-[#A3E635] animate-ping" />
              <span>Real-Time GPS Tracking For Everyone</span>
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-[#F8F5EC]">
              Know When Your Food Is Coming &amp;{' '}
              <span className="text-[#E5A83B]">Where It’s Going</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#F8F5EC]/75 max-w-2xl">
              Live GPS visibility for buyers, farmers, and suppliers — track exact harvest origin, live transit coordinates, distance remaining, and arrival ETA.
            </p>
          </div>

          {/* Role Toggle + Share GPS Button */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 rounded-xl bg-white/10 border border-white/15 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewRole('incoming')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewRole === 'incoming'
                    ? 'bg-[#E5A83B] text-[#172019] shadow-sm'
                    : 'text-[#F8F5EC]/80 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Where Food Is Coming</span>
              </button>
              <button
                type="button"
                onClick={() => setViewRole('outgoing')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewRole === 'outgoing'
                    ? 'bg-[#65A30D] text-white shadow-sm'
                    : 'text-[#F8F5EC]/80 hover:text-white'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>Where Food Is Going</span>
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDetectGps}
              className="border-[#E5A83B]/50 text-[#E5A83B] hover:bg-[#E5A83B]/15"
              leftIcon={
                gpsStatus === 'locating' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Compass className="w-4 h-4" />
                )
              }
            >
              {gpsStatus === 'active'
                ? 'GPS Active'
                : gpsStatus === 'locating'
                  ? 'Detecting GPS...'
                  : 'Use My Live GPS'}
            </Button>
          </div>
        </div>

        {gpsError && (
          <div className="mb-6 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}

        {/* Main Grid: Shipments List + Live Map & Telemetry */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Active Shipments Selector */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#F8F5EC]/60">
                Active Farm-to-Table Routes ({shipments.length})
              </span>
              {viewRole === 'outgoing' && (
                <button
                  type="button"
                  onClick={() => setIsBroadcasting(!isBroadcasting)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer flex items-center gap-1 ${
                    isBroadcasting
                      ? 'bg-[#65A30D]/25 border-[#65A30D] text-[#A3E635]'
                      : 'bg-white/5 border-white/20 text-[#F8F5EC]/70 hover:text-white'
                  }`}
                >
                  <Radio className="w-3 h-3" />
                  <span>{isBroadcasting ? 'Broadcasting GPS' : 'Broadcast My GPS'}</span>
                </button>
              )}
            </div>

            {shipments.map((s) => {
              const isSelected = s.id === selectedShipment.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/12 border-[#E5A83B] shadow-xl shadow-black/20'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold text-[#E5A83B]">{s.id}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        s.status === 'arriving'
                          ? 'bg-[#65A30D]/30 text-[#A3E635]'
                          : 'bg-white/10 text-[#F8F5EC]/85'
                      }`}
                    >
                      ETA {s.etaMinutes} min
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#F8F5EC] line-clamp-1">{s.item}</p>
                  <p className="text-xs text-[#F8F5EC]/65 mt-1">
                    {s.origin.label} → {s.destination.label}
                  </p>
                  <div className="mt-3 w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#65A30D] to-[#E5A83B] rounded-full transition-all duration-700"
                      style={{ width: `${Math.round(s.progress * 100)}%` }}
                    />
                  </div>
                </button>
              );
            })}

            {myCoords && (
              <div className="p-4 rounded-2xl bg-[#65A30D]/15 border border-[#65A30D]/35 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#A3E635]">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Your Device GPS Locked</span>
                </div>
                <p className="font-mono text-[11px] text-[#F8F5EC]/85">
                  Lat {myCoords.lat}, Lng {myCoords.lng}
                </p>
              </div>
            )}
          </div>

          {/* Right: Interactive Live GPS Map & Telemetry */}
          <div className="lg:col-span-8 bg-white/8 backdrop-blur-xl border border-white/15 rounded-3xl p-5 sm:p-7 flex flex-col justify-between shadow-2xl">
            {/* Top Telemetry Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#E5A83B] font-bold">
                  <Truck className="w-4 h-4" />
                  <span>{selectedShipment.vehicle}</span>
                </div>
                <h3 className="font-heading font-bold text-lg sm:text-xl text-[#F8F5EC] mt-1">
                  {selectedShipment.item}
                </h3>
                <p className="text-xs text-[#F8F5EC]/70 mt-0.5">
                  Grower: {selectedShipment.farmerName} • Destination: {effectiveDestination.label}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-3.5 py-2 rounded-2xl bg-[#12372A]/80 border border-white/15 text-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#F8F5EC]/60">
                    <Clock className="w-3 h-3 text-[#E5A83B]" />
                    <span>Arrival ETA</span>
                  </div>
                  <p className="text-base sm:text-lg font-extrabold text-[#E5A83B]">
                    {selectedShipment.etaMinutes} mins
                  </p>
                </div>

                <div className="px-3.5 py-2 rounded-2xl bg-[#12372A]/80 border border-white/15 text-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#F8F5EC]/60">
                    <MapPin className="w-3 h-3 text-[#A3E635]" />
                    <span>Distance</span>
                  </div>
                  <p className="text-base sm:text-lg font-extrabold text-[#A3E635]">
                    {remainingKm} km
                  </p>
                </div>
              </div>
            </div>

            {/* Live Route Map Canvas */}
            <div className="relative my-5 h-56 sm:h-64 rounded-2xl bg-[#071A13] border border-white/10 overflow-hidden p-4 flex flex-col justify-between">
              {/* Map Grid */}
              <div className="absolute inset-0 bg-[radial-gradient(rgba(163,230,53,0.12)_1px,transparent_1px)] [background-size:22px_22px]" />

              {/* Animated SVG Route Curve */}
              <svg
                viewBox="0 0 600 180"
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                <path
                  d="M 60 130 Q 230 25, 340 95 T 540 55"
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="4"
                  strokeDasharray="8 8"
                />
                <motion.path
                  d="M 60 130 Q 230 25, 340 95 T 540 55"
                  fill="none"
                  stroke="#A3E635"
                  strokeWidth="4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: selectedShipment.progress }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              </svg>

              {/* Origin Pin */}
              <div className="relative z-10 flex items-center justify-between text-[11px]">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#12372A]/90 border border-white/15 backdrop-blur-md">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5A83B]" />
                  <div>
                    <p className="font-bold text-[#F8F5EC]">{selectedShipment.origin.label}</p>
                    <p className="font-mono text-[10px] text-[#F8F5EC]/60">
                      {selectedShipment.origin.lat}, {selectedShipment.origin.lng}
                    </p>
                  </div>
                </div>

                {/* Live Coordinates Pill */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#65A30D]/25 border border-[#A3E635]/40 text-[#A3E635] font-mono text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-[#A3E635] animate-ping" />
                  <span>
                    GPS: {liveVehicleCoords.lat}, {liveVehicleCoords.lng}
                  </span>
                </div>
              </div>

              {/* Moving Vehicle Marker */}
              <motion.div
                className="relative z-10 self-center my-auto flex flex-col items-center"
                animate={{ y: [0, -4, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <div className="w-11 h-11 rounded-2xl bg-[#E5A83B] text-[#172019] shadow-lg shadow-[#E5A83B]/40 flex items-center justify-center border-2 border-white">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-black/70 text-[10px] font-bold text-[#F8F5EC] border border-white/15">
                  {Math.round(selectedShipment.progress * 100)}% of route completed
                </span>
              </motion.div>

              {/* Destination Pin */}
              <div className="relative z-10 flex items-center justify-between text-[11px]">
                <div className="text-[#F8F5EC]/60 text-[11px]">
                  Driver: <span className="text-[#F8F5EC] font-medium">{selectedShipment.driverPhone}</span>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#12372A]/90 border border-[#A3E635]/40 backdrop-blur-md">
                  <MapPin className="w-3.5 h-3.5 text-[#A3E635]" />
                  <div>
                    <p className="font-bold text-[#F8F5EC]">{effectiveDestination.label}</p>
                    <p className="font-mono text-[10px] text-[#F8F5EC]/60">
                      {effectiveDestination.lat}, {effectiveDestination.lng}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Checkpoint Stepper + Google Maps Link */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
                {steps.map((step) => (
                  <div
                    key={step.key}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] flex items-center gap-1.5 ${
                      step.done
                        ? 'bg-[#65A30D]/20 border-[#65A30D]/40 text-[#F8F5EC]'
                        : 'bg-white/5 border-white/10 text-[#F8F5EC]/45'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        step.done ? 'text-[#A3E635]' : 'text-[#F8F5EC]/30'
                      }`}
                    />
                    <span className="truncate font-medium">{step.label}</span>
                  </div>
                ))}
              </div>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E5A83B] hover:bg-[#d89a2c] text-[#172019] font-bold text-xs transition-colors shrink-0"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
