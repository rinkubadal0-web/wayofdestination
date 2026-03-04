import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, MapPin, Route, Search, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardMenuSheet } from "./DashboardMenuSheet";
import { ModeSwitchBanner } from "./ModeSwitchBanner";
import { useDebounce } from "../helpers/useDebounce";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import { DriverAvailableDuties } from "./DriverAvailableDuties";
import { DriverMyDuties } from "./DriverMyDuties";
import { SubscriptionBanner } from "./SubscriptionBanner";
import styles from "./DriverHomeDashboard.module.css";

const LOCAL_RANGE_OPTIONS = [5, 10, 20, 30, 40, 50, 60];
const OUTSTATION_RANGE_OPTIONS = [50, 100, 200, 300, 500, 800, 1000];

export const DriverHomeDashboard = () => {
  const [activeView, setActiveView] = useState<"available" | "my-duties">("available");
  const [dutyTypeTab, setDutyTypeTab] = useState<"local" | "outstation">("local");

  // Local range filter state
  const [selectedLocalRange, setSelectedLocalRange] = useState<number | null>(null);
  // Outstation range filter state
  const [selectedOutstationRange, setSelectedOutstationRange] = useState<number | null>(null);

  const [driverLat, setDriverLat] = useState<number | null>(null);
  const [driverLng, setDriverLng] = useState<number | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState(false);

  const [citySearch, setCitySearch] = useState("");
  const debouncedCitySearch = useDebounce(citySearch, 500);

  const requestLocation = (onSuccess: () => void) => {
    if (driverLat !== null && driverLng !== null) {
      // Already have location
      onSuccess();
      return;
    }
    setIsGettingLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDriverLat(pos.coords.latitude);
          setDriverLng(pos.coords.longitude);
          setIsGettingLocation(false);
          setLocationError(false);
          onSuccess();
        },
        () => {
          setIsGettingLocation(false);
          setLocationError(true);
          toast.error("Could not get location. Please enable location services.");
        }
      );
    } else {
      setIsGettingLocation(false);
      setLocationError(true);
      toast.error("Geolocation is not supported by your browser.");
    }
  };

  const handleLocalRangeSelect = (range: number | null) => {
    setSelectedLocalRange(range);
    if (range !== null) {
      requestLocation(() => {});
    }
  };

  const handleOutstationRangeSelect = (range: number | null) => {
    setSelectedOutstationRange(range);
    if (range !== null) {
      requestLocation(() => {});
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <DashboardMenuSheet />
        </div>
        <h1 className={styles.appName}>REACH CAB</h1>
        <div className={styles.headerRight}>
          <ModeSwitchBanner />
        </div>
      </header>

      <div className={styles.viewToggle}>
        <button
          className={`${styles.viewTab} ${activeView === "available" ? styles.active : ""}`}
          onClick={() => setActiveView("available")}
        >
          Available Duties
        </button>
        <button
          className={`${styles.viewTab} ${activeView === "my-duties" ? styles.active : ""}`}
          onClick={() => setActiveView("my-duties")}
        >
          My Duties
        </button>
      </div>

      {activeView === "available" && (
        <div className={styles.filtersSection}>
          <div className={styles.typeToggleContainer}>
            <button
              className={`${styles.typeButton} ${dutyTypeTab === "local" ? styles.active : ""}`}
              onClick={() => setDutyTypeTab("local")}
            >
              <MapPin size={24} />
              <div className={styles.typeText}>
                <span className={styles.typeLabel}>Local Duty</span>
                <span className={styles.typeSub}>Same City Trips</span>
              </div>
            </button>
            <button
              className={`${styles.typeButton} ${dutyTypeTab === "outstation" ? styles.active : ""}`}
              onClick={() => setDutyTypeTab("outstation")}
            >
              <Route size={24} />
              <div className={styles.typeText}>
                <span className={styles.typeLabel}>Outstation Duty</span>
                <span className={styles.typeSub}>Different City Trips</span>
              </div>
            </button>
          </div>

          {dutyTypeTab === "local" && (
            <div className={styles.rangeFilterWrapper}>
              <div className={styles.rangeScroll}>
                <button
                  className={`${styles.rangeButton} ${selectedLocalRange === null ? styles.active : ""}`}
                  onClick={() => handleLocalRangeSelect(null)}
                >
                  All
                </button>
                {LOCAL_RANGE_OPTIONS.map((range) => (
                  <button
                    key={range}
                    className={`${styles.rangeButton} ${selectedLocalRange === range ? styles.active : ""}`}
                    onClick={() => handleLocalRangeSelect(range)}
                  >
                    {range} km
                  </button>
                ))}
              </div>
              {selectedLocalRange !== null && (
                <div className={styles.locationNotice}>
                  {isGettingLocation ? (
                    <><Spinner size="sm" /> Getting location...</>
                  ) : locationError ? (
                    <span className={styles.errorText}>Enable location for range filter</span>
                  ) : (
                    <>📍 Using your location</>
                  )}
                </div>
              )}
            </div>
          )}

          {dutyTypeTab === "outstation" && (
            <>
              <div className={styles.searchContainer}>
                <Search size={18} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search by city (e.g. Delhi)"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  className={styles.searchInput}
                />
                {citySearch && (
                  <button className={styles.clearSearch} onClick={() => setCitySearch("")}>
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Outstation range filter - only shown when no city search */}
              {!citySearch && (
                <div className={styles.rangeFilterWrapper}>
                  <div className={styles.rangeLabel}>Filter by distance from you:</div>
                  <div className={styles.rangeScroll}>
                    <button
                      className={`${styles.rangeButton} ${selectedOutstationRange === null ? styles.active : ""}`}
                      onClick={() => handleOutstationRangeSelect(null)}
                    >
                      All
                    </button>
                    {OUTSTATION_RANGE_OPTIONS.map((range) => (
                      <button
                        key={range}
                        className={`${styles.rangeButton} ${selectedOutstationRange === range ? styles.active : ""}`}
                        onClick={() => handleOutstationRangeSelect(range)}
                      >
                        {range} km
                      </button>
                    ))}
                  </div>
                  {selectedOutstationRange !== null && (
                    <div className={styles.locationNotice}>
                      {isGettingLocation ? (
                        <><Spinner size="sm" /> Getting location...</>
                      ) : locationError ? (
                        <span className={styles.errorText}>Enable location for range filter</span>
                      ) : (
                        <>📍 Using your location</>
                      )}
                    </div>
                  )}
                </div>
              )}

              <SubscriptionBanner />
            </>
          )}

          <DriverAvailableDuties
            dutyTypeTab={dutyTypeTab}
            selectedRange={dutyTypeTab === "local" ? selectedLocalRange : null}
            outstationRangeKm={dutyTypeTab === "outstation" ? (selectedOutstationRange ?? undefined) : undefined}
            driverLat={driverLat}
            driverLng={driverLng}
            debouncedCitySearch={debouncedCitySearch}
          />
        </div>
      )}

      {activeView === "my-duties" && (
        <DriverMyDuties />
      )}

      <Button
        asChild
        className={styles.fab}
        size="lg"
        variant="primary"
      >
        <Link to="/duties/new">
          <Plus size={24} /> Post Duty
        </Link>
      </Button>
    </div>
  );
};