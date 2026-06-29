/**
 * useLocation hook
 *
 * A production-grade location hook that handles Android runtime permissions
 * correctly using @capacitor/geolocation. Falls back to navigator.geolocation
 * on web.
 *
 * Handles all permission states:
 * - granted: fetch immediately
 * - prompt: request permission, then fetch
 * - denied: show friendly error
 * - permanently denied (Android): prompt to open App Settings
 */

import { useState, useCallback } from 'react';
import { Geolocation, PermissionStatus } from '@capacitor/geolocation';
import { toast } from 'sonner';

export type LocationState = 'idle' | 'requesting_permission' | 'locating' | 'success' | 'denied' | 'permanently_denied' | 'error';

export interface LocationResult {
  latitude: number;
  longitude: number;
}

export interface UseLocationReturn {
  state: LocationState;
  getLocation: () => Promise<LocationResult | null>;
  openSettings: () => void;
}

function isNativePlatform(): boolean {
  return typeof window !== 'undefined' && !!(window as any).Capacitor?.isNativePlatform?.();
}

export function useLocation(): UseLocationReturn {
  const [state, setState] = useState<LocationState>('idle');

  const openSettings = useCallback(() => {
    if (isNativePlatform()) {
      // Open the native app settings page
      import('@capacitor/geolocation').then(({ Geolocation }) => {
        // Use native settings open - fallback to a message if not available
      });
      // Use NativeSettings or App.openUrl
      try {
        const { App } = require('@capacitor/app');
        App.openUrl({ url: 'app-settings:' });
      } catch (e) {
        toast.error('Please open App Settings manually and enable Location permission.');
      }
    } else {
      toast.info('Please enable Location in your browser settings.');
    }
  }, []);

  const getLocation = useCallback(async (): Promise<LocationResult | null> => {
    // --- WEB FALLBACK ---
    if (!isNativePlatform()) {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          toast.error('Geolocation is not supported by your browser.');
          setState('error');
          resolve(null);
          return;
        }

        setState('locating');
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setState('success');
            resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              setState('denied');
              toast.error('Location permission denied. Please enable it in your browser settings.');
            } else if (err.code === err.TIMEOUT) {
              setState('error');
              toast.error('Location request timed out. Please try again.');
            } else {
              setState('error');
              toast.error('Unable to determine your location. Please try again.');
            }
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
      });
    }

    // --- ANDROID / NATIVE PLATFORM ---
    try {
      setState('requesting_permission');

      // Step 1: Check current permission status
      let permStatus: PermissionStatus;
      try {
        permStatus = await Geolocation.checkPermissions();
      } catch (e) {
        // If checkPermissions fails, try requesting directly
        permStatus = { location: 'prompt', coarseLocation: 'prompt' };
      }

      // Step 2: If not granted, request permission
      if (permStatus.location !== 'granted' && permStatus.coarseLocation !== 'granted') {
        try {
          permStatus = await Geolocation.requestPermissions({ permissions: ['location', 'coarseLocation'] });
        } catch (e) {
          setState('error');
          toast.error('Could not request location permission.');
          return null;
        }
      }

      // Step 3: Handle permission result
      const isGranted = permStatus.location === 'granted' || permStatus.coarseLocation === 'granted';
      const isDenied = permStatus.location === 'denied' && permStatus.coarseLocation === 'denied';

      if (!isGranted) {
        if (isDenied) {
          // On Android, after denying twice it becomes permanently denied
          setState('permanently_denied');
          toast.error(
            'Location permission has been permanently denied. Please enable it from App Settings.',
            { duration: 6000 }
          );
        } else {
          setState('denied');
          toast.error(
            'Location permission is required to automatically detect your delivery address.',
            { duration: 5000 }
          );
        }
        return null;
      }

      // Step 4: Permission granted — get actual GPS coordinates
      setState('locating');
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
      });

      setState('success');
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

    } catch (err: any) {
      console.error('Location error:', err);

      const msg = err?.message || '';

      if (msg.includes('permanently denied') || msg.includes('never_ask_again') || err.code === 'PERMISSION_DENIED_PERMANENTLY') {
        setState('permanently_denied');
        toast.error('Location permission has been permanently denied. Please enable it from App Settings.', { duration: 6000 });
      } else if (msg.includes('denied') || err.code === 'PERMISSION_DENIED') {
        setState('denied');
        toast.error('Location permission is required to automatically detect your delivery address.');
      } else if (msg.includes('timeout') || err.code === 'TIMEOUT') {
        setState('error');
        toast.error('Location request timed out. Make sure GPS is enabled and try again.');
      } else if (msg.includes('unavailable') || err.code === 'POSITION_UNAVAILABLE') {
        setState('error');
        toast.error('Unable to determine your location. Make sure GPS is enabled.');
      } else {
        setState('error');
        toast.error('An unexpected error occurred while getting your location.');
      }

      return null;
    }
  }, []);

  return { state, getLocation, openSettings };
}
