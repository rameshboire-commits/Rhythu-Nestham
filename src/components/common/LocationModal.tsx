import React, { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { MapPin, Compass, RefreshCw, CheckCircle2, AlertCircle, Navigation } from 'lucide-react';
import {
  UserLocation,
  PRESET_LOCATIONS,
  detectBrowserGpsLocation,
  saveUserLocation,
} from '../../lib/location';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: UserLocation | null;
  onSelectLocation: (loc: UserLocation) => void;
  roleLabel?: 'Consumer' | 'Farmer' | 'Supplier';
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  onClose,
  currentLocation,
  onSelectLocation,
}) => {
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customLabel, setCustomLabel] = useState('');

  const handleDetectGps = async () => {
    setIsDetecting(true);
    setError(null);
    try {
      const detected = await detectBrowserGpsLocation();
      onSelectLocation(detected);
      onClose();
    } catch (err: any) {
      setError(
        err?.code === 1
          ? 'Location permission was denied. Please allow location access in your browser or choose a city/village below.'
          : err?.message || 'Unable to detect GPS location. Please choose a location below.'
      );
    } finally {
      setIsDetecting(false);
    }
  };

  const handlePickPreset = (loc: UserLocation) => {
    saveUserLocation(loc);
    onSelectLocation(loc);
    onClose();
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLabel.trim()) return;
    const customLoc: UserLocation = {
      lat: 17.385,
      lng: 78.4867,
      label: customLabel.trim(),
      source: 'manual',
    };
    saveUserLocation(customLoc);
    onSelectLocation(customLoc);
    setCustomLabel('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Your GPS Location"
      maxWidth="sm"
    >
      <div className="space-y-4">
        <p className="text-xs text-[#66736A] leading-relaxed">
          Set your location so consumers see nearby farms &amp; delivery distance, and farmers can tag their exact farm origin.
        </p>

        {currentLocation && (
          <div className="p-3 rounded-xl bg-[#2E7D32]/10 border border-[#2E7D32]/25 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Navigation className="w-4 h-4 text-[#2E7D32] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#12372A] truncate">
                  {currentLocation.label}
                </p>
                <p className="text-[10px] text-[#66736A] font-mono">
                  {currentLocation.lat.toFixed(4)}°N, {currentLocation.lng.toFixed(4)}°E •{' '}
                  {currentLocation.source === 'gps' ? 'Live GPS' : 'Selected'}
                </p>
              </div>
            </div>
            <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          fullWidth
          onClick={handleDetectGps}
          isLoading={isDetecting}
          leftIcon={
            isDetecting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Compass className="w-4 h-4" />
            )
          }
        >
          {isDetecting ? 'Detecting GPS Location...' : 'Detect My Current GPS Location'}
        </Button>

        {error && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Preset Districts */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#12372A]">
            Or Select City / Farming District
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PRESET_LOCATIONS.map((loc) => {
              const active = currentLocation?.label === loc.label;
              return (
                <button
                  key={loc.label}
                  type="button"
                  onClick={() => handlePickPreset(loc)}
                  className={`px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#12372A] text-[#F8F5EC] border-[#12372A]'
                      : 'bg-[#F8F5EC] text-[#12372A] border-[#12372A]/10 hover:border-[#2E7D32]/40'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#E5A83B]" />
                  <span className="truncate">{loc.label.split(',')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Village / Address */}
        <form onSubmit={handleSaveCustom} className="pt-2 border-t border-[#12372A]/10 flex gap-2">
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Enter village, mandal, or area..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#F8F5EC] border border-[#12372A]/15 text-xs text-[#172019] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
          />
          <Button type="submit" variant="outline" size="sm">
            Save
          </Button>
        </form>
      </div>
    </Modal>
  );
};
