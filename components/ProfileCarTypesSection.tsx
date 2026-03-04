import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";

import { useCarTypesList } from "../helpers/useCarTypesList";
import { useUserCarTypes, useUpdateUserCarTypes } from "../helpers/useUserCarTypes";

import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Skeleton } from "./Skeleton";

import styles from "./ProfileCarTypesSection.module.css";

export function ProfileCarTypesSection() {
  const { data: allCarTypes, isLoading: isLoadingAllTypes } = useCarTypesList();
  const { data: userCarTypes, isLoading: isLoadingUserTypes } = useUserCarTypes();
  const updateMutation = useUpdateUserCarTypes();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

  // Sync state when data loads
  useEffect(() => {
    if (userCarTypes) {
      setSelectedIds(userCarTypes);
      setHasChanges(false);
    }
  }, [userCarTypes]);

  const handleToggle = (id: number) => {
    setSelectedIds((prev) => {
      const isSelected = prev.includes(id);
      const newSelection = isSelected
        ? prev.filter((i) => i !== id)
        : [...prev, id];
      
      // Check if changed from original
      const original = userCarTypes || [];
      const isDifferent = 
        newSelection.length !== original.length || 
        !newSelection.every(val => original.includes(val));
      
      setHasChanges(isDifferent);
      
      return newSelection;
    });
  };

  const handleSave = () => {
    updateMutation.mutate(
      { carTypeIds: selectedIds },
      {
        onSuccess: () => {
          setHasChanges(false);
        },
      }
    );
  };

  if (isLoadingAllTypes || isLoadingUserTypes) {
    return <ProfileCarTypesSkeleton />;
  }

  // If we have no car types definition, we can't show anything useful
  if (!allCarTypes || allCarTypes.length === 0) {
    return null; 
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>Car Types for Bidding</h2>
          <p className={styles.cardDescription}>
            Select the car types you can drive. You will only be able to bid on duties matching these car types.
          </p>
        </div>
      </div>

      <div className={styles.grid}>
        {allCarTypes.map((type) => {
          const isChecked = selectedIds.includes(type.id);
          return (
            <label key={type.id} className={styles.checkboxItem}>
              <Checkbox 
                checked={isChecked}
                onChange={() => handleToggle(type.id)}
                id={`car-type-${type.id}`}
              />
              <span className={styles.checkboxLabel}>{type.name}</span>
            </label>
          );
        })}
      </div>

      <div className={styles.actions}>
        <Button
          onClick={handleSave}
          disabled={!hasChanges || updateMutation.isPending}
          variant="secondary"
        >
          {updateMutation.isPending ? "Saving..." : (
            <>
              <Save size={16} /> Save Car Types
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function ProfileCarTypesSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <Skeleton style={{ width: "15rem", height: "1.5rem", marginBottom: "0.5rem" }} />
        <Skeleton style={{ width: "100%", maxWidth: "30rem", height: "1rem" }} />
      </div>
      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <Skeleton style={{ width: "1.25rem", height: "1.25rem" }} />
            <Skeleton style={{ width: "6rem", height: "1rem" }} />
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        <Skeleton style={{ width: "8rem", height: "2.5rem" }} />
      </div>
    </div>
  );
}