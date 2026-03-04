import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "./Button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { useOwnerDriversList } from "../helpers/ownerDriverHooks";
import { useDriversList } from "../helpers/driverHooks";
import { useCabsList } from "../helpers/cabHooks";
import { useUpdateDutyAssignment } from "../helpers/ownerDriverHooks";
import { useAuth } from "../helpers/useAuth";
import { Truck, User, Users, Edit2 } from "lucide-react";
import styles from "./DutyAssignmentEditor.module.css";

interface DutyAssignmentEditorProps {
  dutyId: number;
  currentCabId: number | null;
  currentDriverId: number | null;
  currentOwnerDriverId: number | null;
  currentCabRegistration?: string | null;
  currentDriverName?: string | null;
  currentOwnerDriverName?: string | null;
  className?: string;
}

export const DutyAssignmentEditor = ({
  dutyId,
  currentCabId,
  currentDriverId,
  currentOwnerDriverId,
  currentCabRegistration,
  currentDriverName,
  currentOwnerDriverName,
  className,
}: DutyAssignmentEditorProps) => {
  const { authState } = useAuth();
  const isOwner = authState.type === "authenticated" && authState.user.role === "owner";

  const [isEditing, setIsEditing] = useState(false);
  const [driverType, setDriverType] = useState<"system" | "fleet">(
    currentOwnerDriverId ? "fleet" : "system"
  );
  const [selectedCabId, setSelectedCabId] = useState<string>(
    currentCabId ? String(currentCabId) : "__empty"
  );
  const [selectedSystemDriverId, setSelectedSystemDriverId] = useState<string>(
    currentDriverId ? String(currentDriverId) : "__empty"
  );
  const [selectedFleetDriverId, setSelectedFleetDriverId] = useState<string>(
    currentOwnerDriverId ? String(currentOwnerDriverId) : "__empty"
  );

  const { data: systemDriversData, isFetching: isFetchingSystemDrivers } = useDriversList();
  const { data: fleetDriversData, isFetching: isFetchingFleetDrivers } = useOwnerDriversList();
  const { data: cabsData, isFetching: isFetchingCabs } = useCabsList();
  const { mutate: updateAssignment, isPending: isUpdating } = useUpdateDutyAssignment();

  const systemDrivers = systemDriversData?.drivers || [];
  const fleetDrivers = fleetDriversData?.drivers || [];
  const cabs = cabsData?.cabs || [];

  // Reset state when props change
  useEffect(() => {
    if (!isEditing) {
      setDriverType(currentOwnerDriverId ? "fleet" : "system");
      setSelectedCabId(currentCabId ? String(currentCabId) : "__empty");
      setSelectedSystemDriverId(currentDriverId ? String(currentDriverId) : "__empty");
      setSelectedFleetDriverId(currentOwnerDriverId ? String(currentOwnerDriverId) : "__empty");
    }
  }, [currentCabId, currentDriverId, currentOwnerDriverId, isEditing]);

  const handleSave = () => {
    const cabId = selectedCabId === "__empty" ? undefined : Number(selectedCabId);
    const systemId = selectedSystemDriverId === "__empty" ? undefined : Number(selectedSystemDriverId);
    const fleetId = selectedFleetDriverId === "__empty" ? undefined : Number(selectedFleetDriverId);

    updateAssignment(
      {
        dutyId,
        assignedCabId: isOwner ? cabId : undefined,
        assignedDriverId: driverType === "system" ? systemId : undefined,
        assignedOwnerDriverId: driverType === "fleet" ? fleetId : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Assignment updated successfully!");
          setIsEditing(false);
        },
        onError: (err) => {
          toast.error(`Failed to update assignment: ${err.message}`);
        },
      }
    );
  };

  const handleCancel = () => {
    setDriverType(currentOwnerDriverId ? "fleet" : "system");
    setSelectedCabId(currentCabId ? String(currentCabId) : "__empty");
    setSelectedSystemDriverId(currentDriverId ? String(currentDriverId) : "__empty");
    setSelectedFleetDriverId(currentOwnerDriverId ? String(currentOwnerDriverId) : "__empty");
    setIsEditing(false);
  };

  if (!isEditing) {
    const hasSystemDriver = !!currentDriverId;
    const hasFleetDriver = !!currentOwnerDriverId;
    const driverNameDisplay = hasSystemDriver 
      ? currentDriverName 
      : (hasFleetDriver ? currentOwnerDriverName : "Not assigned");
    const badgeText = hasSystemDriver 
      ? "Registered Driver" 
      : (hasFleetDriver ? "Fleet Driver" : null);

    return (
      <div className={`${styles.card} ${className || ""}`}>
        <div className={styles.header}>
          <h3 className={styles.title}>Current Assignment</h3>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsEditing(true)}
          >
            <Edit2 size={14} />
            Change
          </Button>
        </div>

        <div className={styles.assignmentDisplay}>
          <div className={styles.assignmentItem}>
            <div className={styles.assignmentIcon}>
              <Truck size={16} />
            </div>
            <div className={styles.assignmentInfo}>
              <div className={styles.assignmentLabel}>Cab</div>
              <div className={styles.assignmentValue}>
                {currentCabRegistration || "Not assigned"}
              </div>
            </div>
          </div>

          <div className={styles.assignmentItem}>
            <div className={styles.assignmentIcon}>
              <User size={16} />
            </div>
            <div className={styles.assignmentInfo}>
              <div className={styles.assignmentLabel}>Driver</div>
              <div className={styles.assignmentValue}>
                {driverNameDisplay}
                {badgeText && (
                  <span className={styles.typeBadge}>{badgeText}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.card} ${className || ""}`}>
      <div className={styles.header}>
        <h3 className={styles.title}>Change Assignment</h3>
      </div>

      <div className={styles.editForm}>
        {isOwner && (
          <div className={styles.formField}>
            <label className={styles.formLabel}>
              <Truck size={14} />
              Select Cab
            </label>
            <Select
              value={selectedCabId}
              onValueChange={setSelectedCabId}
              disabled={isFetchingCabs}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a cab" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__empty">No Cab</SelectItem>
                {cabs
                  .filter((cab) => cab.isActive)
                  .map((cab) => (
                    <SelectItem key={cab.id} value={String(cab.id)}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        <span>{cab.registrationNumber}</span>
                        <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                          {cab.modelName || "Unknown Model"} • {cab.carTypeName}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className={styles.formField}>
          <label className={styles.formLabel}>
            <Users size={14} />
            Driver Assignment
          </label>
          
          {isOwner && (
            <div className={styles.driverTypeToggle}>
              <button
                className={`${styles.driverTypeBtn} ${driverType === "system" ? styles.driverTypeBtnActive : ""}`}
                onClick={() => setDriverType("system")}
                type="button"
              >
                Registered Driver
              </button>
              <button
                className={`${styles.driverTypeBtn} ${driverType === "fleet" ? styles.driverTypeBtnActive : ""}`}
                onClick={() => setDriverType("fleet")}
                type="button"
              >
                My Fleet Driver
              </button>
            </div>
          )}

          {(!isOwner || driverType === "system") && (
            <Select
              value={selectedSystemDriverId}
              onValueChange={setSelectedSystemDriverId}
              disabled={isFetchingSystemDrivers}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select registered driver" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__empty">No Driver</SelectItem>
                {systemDrivers.map((driver) => (
                  <SelectItem key={driver.id} value={String(driver.id)}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                      <span>{driver.displayName}</span>
                      {driver.phone && (
                        <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                          {driver.phone}
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isOwner && driverType === "fleet" && (
            <Select
              value={selectedFleetDriverId}
              onValueChange={setSelectedFleetDriverId}
              disabled={isFetchingFleetDrivers}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select fleet driver" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__empty">No Driver</SelectItem>
                {fleetDrivers
                  .filter((driver) => driver.isActive !== false)
                  .map((driver) => (
                    <SelectItem key={driver.id} value={String(driver.id)}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        <span>{driver.driverName}</span>
                        {driver.driverPhone && (
                          <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                            {driver.driverPhone}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className={styles.formActions}>
          <Button
            size="sm"
            variant="outline"
            onClick={handleCancel}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={handleSave}
            disabled={isUpdating}
          >
            {isUpdating ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
};