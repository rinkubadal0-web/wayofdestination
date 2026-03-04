import React, { useState } from "react";
import { useAuth } from "../helpers/useAuth";
import { useDutiesList } from "../helpers/useDutiesList";
import { useCancelDuty } from "../helpers/useCancelDuty";
import { DutyCard } from "./DutyCard";
import { Skeleton } from "./Skeleton";
import { DutyStatusArrayValues } from "../helpers/schema";
import styles from "./UserHomeDashboard.module.css";

type OrderStatus = "accepted" | "on_way" | "completed" | "open";

const statusLabels: Record<OrderStatus, string> = {
  accepted: "Accepted",
  on_way: "On Way",
  completed: "Completed",
  open: "Open",
};

export const UserHomeDashboardOrdersTab: React.FC = () => {
  const { authState } = useAuth();
  const user = authState.type === "authenticated" ? authState.user : null;
  
  const [statusTab, setStatusTab] = useState<OrderStatus>("accepted");

  const { data: duties, isLoading } = useDutiesList(
    {
      postedByUserId: user?.id,
      status: statusTab,
    },
    { enabled: !!user?.id }
  );

  const { mutate: cancelDuty, isPending: isCancelling } = useCancelDuty();

  const handleCancel = (dutyId: number) => {
    if (window.confirm("Are you sure you want to cancel this booking?")) {
      cancelDuty({ dutyId });
    }
  };

  return (
    <div className={styles.ordersTab}>
      <div className={styles.ordersHeader}>
        <h2 className={styles.ordersTitle}>My Orders</h2>
        
        <div className={styles.statusTabs}>
          {(["accepted", "on_way", "open", "completed"] as OrderStatus[]).map((status) => (
            <button
              key={status}
              className={`${styles.statusTab} ${
                statusTab === status ? styles.statusTabActive : ""
              }`}
              onClick={() => setStatusTab(status)}
            >
              {statusLabels[status]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.ordersList}>
        {isLoading ? (
          <div className={styles.loadingState}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={styles.skeletonCard}>
                <Skeleton style={{ height: "150px" }} />
              </div>
            ))}
          </div>
        ) : duties && duties.length > 0 ? (
          duties.map((duty) => (
                        <DutyCard
              key={duty.id}
              duty={duty}
              currentUserId={user?.id}
              onCancel={handleCancel}
              isCancelling={isCancelling}
              isUserMode={true}
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            <p>No {statusTab} orders found.</p>
          </div>
        )}
      </div>
    </div>
  );
};