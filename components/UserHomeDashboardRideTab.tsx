import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Crosshair,
  Banknote,
  Car,
  Search,
  Package,
  Globe,
  Bike,
  CarTaxiFront,
  Truck,
  Ambulance,
  Wrench,
  Loader2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useServiceCategories } from "../helpers/useServiceCategories";
import { useAuth } from "../helpers/useAuth";
import { Skeleton } from "./Skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "./Avatar";
import { DashboardMenuSheet } from "./DashboardMenuSheet";
import styles from "./UserHomeDashboard.module.css";

interface Props {
  onNavigateToOrders: () => void;
}

// Map service category icon names to Lucide components
const getCategoryIcon = (iconName: string) => {
  const lower = iconName.toLowerCase();
  if (lower.includes("globe") || lower.includes("outstation")) return <Globe size={20} />;
  if (lower.includes("bike") || lower.includes("moto")) return <Bike size={20} />;
  if (lower.includes("auto") || lower.includes("taxi")) return <CarTaxiFront size={20} />;
  if (lower.includes("truck") || lower.includes("freight")) return <Truck size={20} />;
  if (lower.includes("package") || lower.includes("delivery")) return <Package size={20} />;
  if (lower.includes("ambulance") || lower.includes("medical")) return <Ambulance size={20} />;
  if (lower.includes("wrench") || lower.includes("recovery")) return <Wrench size={20} />;
  if (lower.includes("user") || lower.includes("sharing")) return <Users size={20} />;

  // Default fallback
  return <Car size={20} />;
};

export const UserHomeDashboardRideTab: React.FC<Props> = ({
  onNavigateToOrders,
}) => {
  const { data: serviceCategories, isLoading: isLoadingCategories } =
    useServiceCategories();
  const { authState } = useAuth();
  const navigate = useNavigate();

  const user = authState.type === "authenticated" ? authState.user : null;

  const [locationState, setLocationState] = useState<{
    lat: number | null;
    lng: number | null;
    loading: boolean;
  }>({ lat: null, lng: null, loading: true });

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationState({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            loading: false,
          });
        },
        (error) => {
          console.error("Error getting location", error);
          setLocationState((prev) => ({ ...prev, loading: false }));
          toast.error("Could not fetch location. Please enable GPS.");
        }
      );
    } else {
      setLocationState((prev) => ({ ...prev, loading: false }));
      toast.error("Geolocation is not supported by this browser.");
    }
  }, []);

  const bookingBaseUrl = `/duties/new?intent=book`;

  return (
    <div className={styles.rideTab}>
      {/* 1. Map / Hero Area */}
      <div className={styles.mapArea}>
        <div className={styles.mapGrid} />
        <div className={styles.mapOverlay} />

        {/* Floating Header Overlay */}
        <div className={styles.mapHeader}>
          {/* Left: Avatar → profile */}
          <button
            className={styles.mapHeaderAvatarBtn}
            onClick={() => navigate("/profile")}
            aria-label="Go to profile"
          >
            <Avatar className={styles.mapAvatarSize}>
              {user?.avatarUrl && (
                <AvatarImage src={user.avatarUrl} alt={user.displayName} />
              )}
              <AvatarFallback>
                {user ? user.displayName.substring(0, 2).toUpperCase() : "?"}
              </AvatarFallback>
            </Avatar>
          </button>

          {/* Right: DashboardMenuSheet — uses its own internal trigger (Menu icon) */}
          <div className={styles.mapHeaderRight}>
            <DashboardMenuSheet />
          </div>
        </div>

        {/* Pulsing Location Dot - Represents current location */}
        {locationState.lat && locationState.lng && (
          <div className={styles.pulseDotContainer}>
            <div className={styles.pulseRing} />
            <div className={styles.pulseDot} />
          </div>
        )}

        {/* Loading indicator for map if location is being fetched */}
        {locationState.loading && (
          <div className={styles.mapLoadingOverlay}>
            <Loader2 className={styles.mapSpinner} size={24} />
            <span>Locating...</span>
          </div>
        )}

        {/* Map Controls Container */}
        <div className={styles.mapControls}>
          {/* GPS Button */}
          <button className={styles.gpsButton} aria-label="Current Location">
            <Crosshair size={20} />
          </button>
        </div>
      </div>

      {/* 2. Green Info Banner */}
      <div className={styles.greenBanner}>
        <Banknote size={20} />
        <span>Toll + Parking + Tax Included in fare</span>
      </div>

      <div className={styles.mainContent}>
        {/* 3. Service Categories — horizontal scrollable row */}
        <div className={styles.serviceCategoriesSection}>
          <h3 className={styles.sectionTitle}>What are you looking for?</h3>

          {isLoadingCategories ? (
            <div className={styles.serviceCategoriesRow}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className={styles.categorySkeleton}>
                  <Skeleton className={styles.skeletonIcon} />
                  <Skeleton className={styles.skeletonText} />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.serviceCategoriesRow}>
              {serviceCategories?.map((category) => (
                <Link
                  key={category.id}
                  to={`${bookingBaseUrl}&serviceCategoryId=${category.id}`}
                  className={styles.serviceCategoryCard}
                >
                  <div className={styles.categoryIconWrapper}>
                    {getCategoryIcon(category.iconName || category.name)}
                  </div>
                  <span className={styles.categoryName}>{category.displayName}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* 4. Search Bar */}
        <div className={styles.searchSection}>
          <Link to={bookingBaseUrl} className={styles.searchBar}>
            <Search size={20} className={styles.searchIcon} />
            <span className={styles.searchText}>Where to & for how much?</span>
          </Link>
        </div>

        {/* 5. Bottom Section - Two Action Cards */}
        <div className={styles.actionCards}>
          <Link to={bookingBaseUrl} className={styles.actionCard}>
            <span className={styles.actionCardTitle}>Request a car</span>
            <div className={styles.actionCardGraphic}>
              <Car size={40} className={styles.primaryGraphic} />
            </div>
          </Link>

          <button onClick={onNavigateToOrders} className={styles.actionCard}>
            <span className={styles.actionCardTitle}>My bookings</span>
            <div className={styles.actionCardGraphic}>
              <Package size={40} className={styles.secondaryGraphic} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};