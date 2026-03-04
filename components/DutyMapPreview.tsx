import React from "react";
import { Map, Navigation } from "lucide-react";
import { MAPBOX_PUBLIC_TOKEN } from "../helpers/_publicConfigs";
import styles from "./DutyMapPreview.module.css";

interface DutyMapPreviewProps {
  pickLat: number | null;
  pickLng: number | null;
  pickCity: string;
  dropLat: number | null;
  dropLng: number | null;
  dropCity: string;
  stops?: Array<{ city: string; address: string; stopOrder: number }>;
  estimatedDistance?: number | string | null;
  className?: string;
}

/**
 * Encodes a single integer value using Google's Polyline Encoding Algorithm.
 */
function encodeNumber(num: number): string {
  let sgnNum = num << 1;
  if (num < 0) sgnNum = ~sgnNum;
  let encoded = "";
  while (sgnNum >= 0x20) {
    encoded += String.fromCharCode((0x20 | (sgnNum & 0x1f)) + 63);
    sgnNum >>= 5;
  }
  encoded += String.fromCharCode(sgnNum + 63);
  return encoded;
}

/**
 * Encodes an array of [lng, lat] coordinate pairs into a Google Polyline string.
 * Mapbox Static Images API requires polyline-encoded paths, not raw coordinate strings.
 */
function encodePolyline(coordinates: [number, number][]): string {
  let encoded = "";
  let prevLat = 0;
  let prevLng = 0;
  for (const [lng, lat] of coordinates) {
    const latRound = Math.round(lat * 1e5);
    const lngRound = Math.round(lng * 1e5);
    encoded += encodeNumber(latRound - prevLat);
    encoded += encodeNumber(lngRound - prevLng);
    prevLat = latRound;
    prevLng = lngRound;
  }
  return encoded;
}

export const DutyMapPreview: React.FC<DutyMapPreviewProps> = ({
  pickLat,
  pickLng,
  pickCity,
  dropLat,
  dropLng,
  dropCity,
  estimatedDistance,
  className,
}) => {
  const hasCoords =
    pickLat !== null &&
    pickLng !== null &&
    dropLat !== null &&
    dropLng !== null;

  const numericDistance = estimatedDistance
    ? parseFloat(String(estimatedDistance))
    : 0;
  const hasDistance = numericDistance > 0;

  let mapUrl = "";

  if (hasCoords) {
    const markers = [
      `pin-l+22c55e(${pickLng},${pickLat})`,
      `pin-l+ef4444(${dropLng},${dropLat})`,
    ];

    // Mapbox Static Images API requires polyline-encoded path coordinates, not raw strings
    const encodedPath = encodePolyline([
      [pickLng, pickLat],
      [dropLng, dropLat],
    ]);
    const pathOverlay = `path-4+3b82f6-0.8(${encodeURIComponent(encodedPath)})`;

    const overlays = [...markers, pathOverlay].join(",");
    mapUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/${overlays}/auto/800x400@2x?access_token=${MAPBOX_PUBLIC_TOKEN}&padding=60`;
  }

  return (
    <div className={`${styles.container} ${className || ""}`}>
      {hasCoords ? (
        <img
          src={mapUrl}
          alt={`Map route from ${pickCity} to ${dropCity}`}
          className={styles.mapImage}
          loading="lazy"
        />
      ) : (
        <div className={styles.placeholder}>
          <Map className={styles.placeholderIcon} size={24} />
          <div className={styles.placeholderText}>
            <span>{pickCity}</span>
            <span className={styles.arrow}>→</span>
            <span>{dropCity}</span>
          </div>
          <div className={styles.placeholderSubtext}>
            Map preview unavailable
          </div>
        </div>
      )}

      {hasDistance && (
        <div className={styles.distanceBadge}>
          <Navigation size={12} className={styles.distanceIcon} />
          <span>~{numericDistance.toLocaleString("en-IN")} km</span>
        </div>
      )}
    </div>
  );
};