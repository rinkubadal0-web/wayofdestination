import { useState, useEffect } from "react";
import { MAPBOX_PUBLIC_TOKEN } from "./_publicConfigs";

export interface UseMapboxDistanceResult {
  distance: number | null; // distance in km
  duration: number | null; // driving duration in minutes
  isLoading: boolean;
  error: string | null;
  pickCoords: [number, number] | null; // [lng, lat]
  dropCoords: [number, number] | null; // [lng, lat]
}

export function useMapboxDistance(
  pickLocation: string,
  dropLocation: string
): UseMapboxDistanceResult {
  const [distance, setDistance] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pickCoords, setPickCoords] = useState<[number, number] | null>(null);
  const [dropCoords, setDropCoords] = useState<[number, number] | null>(null);

  useEffect(() => {
    // Reset states if inputs are empty or too short
    const isPickValid = pickLocation && pickLocation.trim().length >= 2;
    const isDropValid = dropLocation && dropLocation.trim().length >= 2;

    if (!isPickValid || !isDropValid) {
      setDistance(null);
      setDuration(null);
      setPickCoords(null);
      setDropCoords(null);
      setError(null);
      return;
    }

    const abortController = new AbortController();

    const fetchDistance = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const fetchGeocode = async (location: string): Promise<[number, number]> => {
          const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            location
          )}.json?access_token=${MAPBOX_PUBLIC_TOKEN}&country=in&limit=1`;
          
          const response = await fetch(url, { signal: abortController.signal });
          if (!response.ok) {
            throw new Error(`Failed to geocode ${location}`);
          }
          
          const data = await response.json();
          if (!data.features || data.features.length === 0) {
            throw new Error(`Location not found: ${location}`);
          }
          
          return data.features[0].center as [number, number];
        };

        // 1 & 2. Geocode both locations concurrently
        const [pickCoordinates, dropCoordinates] = await Promise.all([
          fetchGeocode(pickLocation),
          fetchGeocode(dropLocation),
        ]);

        setPickCoords(pickCoordinates);
        setDropCoords(dropCoordinates);

        // 3. Call Directions API
        const directionsUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${pickCoordinates[0]},${pickCoordinates[1]};${dropCoordinates[0]},${dropCoordinates[1]}?access_token=${MAPBOX_PUBLIC_TOKEN}`;
        const dirResponse = await fetch(directionsUrl, { signal: abortController.signal });
        
        if (!dirResponse.ok) {
          throw new Error("Failed to fetch directions");
        }

        const dirData = await dirResponse.json();
        if (!dirData.routes || dirData.routes.length === 0) {
          throw new Error("No driving route found between these locations");
        }

        const route = dirData.routes[0];
        
        // Convert distance from meters to km (rounded to 1 decimal)
        const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
        // Convert duration from seconds to minutes (rounded)
        const durationMin = Math.round(route.duration / 60);

        setDistance(distanceKm);
        setDuration(durationMin);

      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          // Ignore abort errors
          return;
        }
        console.error("Mapbox routing error:", err);
        setError(err instanceof Error ? err.message : "An unknown error occurred");
        setDistance(null);
        setDuration(null);
        setPickCoords(null);
        setDropCoords(null);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce the API call by 800ms
    const timeoutId = setTimeout(() => {
      fetchDistance();
    }, 800);

    return () => {
      clearTimeout(timeoutId);
      abortController.abort();
    };
  }, [pickLocation, dropLocation]);

  return {
    distance,
    duration,
    isLoading,
    error,
    pickCoords,
    dropCoords,
  };
}