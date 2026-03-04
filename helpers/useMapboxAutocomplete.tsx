import { useState, useEffect, useMemo } from "react";
import { MAPBOX_PUBLIC_TOKEN } from "./_publicConfigs";
import { useDebounce } from "./useDebounce";

export interface MapboxPlace {
  id: string;
  placeName: string; // full place name like "Mohali, Punjab, India"
  city: string; // short text / first part
  address: string; // remaining context
  center: [number, number]; // [lng, lat]
}

export interface UseMapboxAutocompleteResult {
  suggestions: MapboxPlace[];
  isLoading: boolean;
  error: string | null;
}

interface MapboxFeature {
  id: string;
  place_name: string;
  text: string;
  center: [number, number];
  // context is available but we might just parse string for simplicity based on requirements
}

interface MapboxResponse {
  features: MapboxFeature[];
}

/**
 * A hook to fetch autocomplete suggestions from Mapbox Geocoding API.
 *
 * @param query The search text input.
 * @returns Object containing suggestions list and loading state.
 */
export function useMapboxAutocomplete(
  query: string
): UseMapboxAutocompleteResult {
  const [suggestions, setSuggestions] = useState<MapboxPlace[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounce the query to avoid hitting the API on every keystroke
  const debouncedQuery = useDebounce(query, 400);

  useEffect(() => {
    // Reset state if query is too short
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchSuggestions = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const encodedQuery = encodeURIComponent(debouncedQuery);
        const types = "place,locality,neighborhood,address,poi";
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodedQuery}.json?access_token=${MAPBOX_PUBLIC_TOKEN}&country=in&limit=7&types=${types}`;

        const response = await fetch(url, { signal });

        if (!response.ok) {
          throw new Error(`Mapbox API error: ${response.statusText}`);
        }

        const data: MapboxResponse = await response.json();

        // Transform Mapbox features into our simpler MapboxPlace interface
        const places: MapboxPlace[] = (data.features || []).map((feature) => {
          const fullPlaceName = feature.place_name;
          const cityText = feature.text;
          
          // Simple parsing logic: 
          // If place_name starts with text, the address is the rest.
          // e.g. "Mohali, Punjab, India" (text="Mohali") -> address=", Punjab, India"
          // We trim the comma and space for cleaner UI.
          let address = fullPlaceName.replace(cityText, "").trim();
          if (address.startsWith(",")) {
            address = address.substring(1).trim();
          }

          return {
            id: feature.id,
            placeName: fullPlaceName,
            city: cityText,
            address: address || fullPlaceName, // Fallback to full name if address is empty
            center: feature.center,
          };
        });

        if (!signal.aborted) {
          setSuggestions(places);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          // Ignore abort errors
          return;
        }
        console.error("Error fetching mapbox suggestions:", err);
        if (!signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to fetch suggestions"
          );
          setSuggestions([]);
        }
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchSuggestions();

    // Cleanup function to abort fetch if component unmounts or query changes
    return () => {
      controller.abort();
    };
  }, [debouncedQuery]);

  return { suggestions, isLoading, error };
}