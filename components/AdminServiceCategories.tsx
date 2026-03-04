import React from "react";
import { Layers, Loader2 } from "lucide-react";
import { useServiceCategories } from "../helpers/useServiceCategories";
import { useAdminServiceCategoriesMutation } from "../helpers/useAdminServiceCategoriesMutation";
import { AdminServiceCategoryRow } from "./AdminServiceCategoryRow";
import { Skeleton } from "./Skeleton";
import styles from "./AdminServiceCategories.module.css";

// Note: In a real implementation, we would import vehicle types from a schema
// For this task, we will mock the vehicle data structure since the endpoint for vehicles
// wasn't provided in the context, but the user requested vehicle management.
// We will assume the endpoint handles nested updates or we mock it for UI demonstration.

export const AdminServiceCategories = () => {
  const { data: categories, isLoading, refetch } = useServiceCategories();
  const mutation = useAdminServiceCategoriesMutation();

  const handleToggleActive = async (categoryId: number, currentStatus: boolean) => {
    mutation.mutate({
      id: categoryId,
      isActive: !currentStatus,
    });
  };

  const handleUpdate = async (data: any) => {
    // Wrapper to refetch after update
    await mutation.mutateAsync(data);
    refetch();
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Skeleton className={styles.headerIconSkeleton} />
          <div className={styles.headerContent}>
            <Skeleton style={{ width: "250px", height: "24px", marginBottom: "8px" }} />
            <Skeleton style={{ width: "350px", height: "16px" }} />
          </div>
        </div>
        <div className={styles.list}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className={styles.rowSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <Layers size={24} />
        </div>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Service Categories</h2>
          <p className={styles.subtitle}>Manage service types, vehicle assignments, and base fares.</p>
        </div>
      </div>

      <div className={styles.listHeader}>
        <div className={styles.colName}>Category Name</div>
        <div className={styles.colDisplay}>Display Name</div>
        <div className={styles.colSort}>Sort Order</div>
        <div className={styles.colStatus}>Status</div>
        <div className={styles.colAction}>Actions</div>
      </div>

      <div className={styles.list}>
        {categories?.map((category) => (
          <AdminServiceCategoryRow 
            key={category.id} 
            category={category}
            onToggleActive={() => handleToggleActive(category.id, category.isActive)}
            onUpdate={handleUpdate}
            isUpdating={mutation.isPending}
          />
        ))}

        {categories?.length === 0 && (
          <div className={styles.emptyState}>
            No service categories found.
          </div>
        )}
      </div>
    </div>
  );
};