import { useState, useEffect, useRef } from 'react';
import { updateDriverLocation } from '../endpoints/driver-location/update_POST.schema';

type Position = {
  lat: number;
  lng: number;
};

type UseDriverLocationTrackerReturn = {
  isTracking: boolean;
  lastPosition: Position | null;
  error: string | null;
};

export const useDriverLocationTracker = (
  dutyId: number, 
  enabled: boolean
): UseDriverLocationTrackerReturn => {
  const [isTracking, setIsTracking] = useState(false);
  const [lastPosition, setLastPosition] = useState<Position | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const watchIdRef = useRef<number | null>(null);
  const intervalIdRef = useRef<NodeJS.Timeout | null>(null);
  const latestPositionRef = useRef<{
    latitude: number;
    longitude: number;
    heading: number | null;
    speed: number | null;
  } | null>(null);

  // Function to send location to server
  const sendLocationUpdate = async () => {
    if (!latestPositionRef.current) return;

    try {
      await updateDriverLocation({
        dutyId,
        latitude: latestPositionRef.current.latitude,
        longitude: latestPositionRef.current.longitude,
        heading: latestPositionRef.current.heading ?? undefined,
        speed: latestPositionRef.current.speed ?? undefined,
      });
    } catch (err) {
      console.error("Failed to send location update:", err);
      // We don't necessarily want to show an error to the user for every failed network request 
      // in a background tracking process, as it might be transient.
    }
  };

  useEffect(() => {
    // Reset state when disabled
    if (!enabled) {
      setIsTracking(false);
      setLastPosition(null);
      setError(null);
      
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
      return;
    }

    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    const handleSuccess = (position: GeolocationPosition) => {
      setIsTracking(true);
      setError(null);

      const { latitude, longitude, heading, speed } = position.coords;
      
      const newPosition = {
        latitude,
        longitude,
        heading,
        speed
      };

      // Check if this is the very first fix we got, if so send immediately
      const isFirstFix = latestPositionRef.current === null;
      
      latestPositionRef.current = newPosition;
      setLastPosition({ lat: latitude, lng: longitude });

      if (isFirstFix) {
        sendLocationUpdate();
      }
    };

    const handleError = (error: GeolocationPositionError) => {
      setIsTracking(false);
      setError(`Geolocation error: ${error.message}`);
    };

    // Start watching position
    watchIdRef.current = navigator.geolocation.watchPosition(
      handleSuccess,
      handleError,
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 5000, // Accept cached positions up to 5s old
      }
    );

    // Set up interval to send updates every 10 seconds
    intervalIdRef.current = setInterval(() => {
      sendLocationUpdate();
    }, 10000);

    // Cleanup function
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
      }
    };
  }, [dutyId, enabled]);

  return { isTracking, lastPosition, error };
};