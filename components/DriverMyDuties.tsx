import React, { useState } from "react";
import { ClipboardList } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { useDutiesList } from "../helpers/useDutiesList";
import { useCancelDuty } from "../helpers/useCancelDuty";
import { DutyCard } from "./DutyCard";
import { Skeleton } from "./Skeleton";
import { toast } from "sonner";
import styles from "./DriverMyDuties.module.css";

type MyDutiesTab = "posted" | "accepted" | "on_way" | "completed";

export const DriverMyDuties: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MyDutiesTab>("posted");
  const { authState } = useAuth();
  const user = authState.type === "authenticated" ? authState.user : null;

  const { mutate: cancelDuty, isPending: isCancelling } = useCancelDuty();

  const handleCancel = (dutyId: number) => {
    cancelDuty(
      { dutyId },
      {
        onSuccess: () => {
          toast.success("Duty cancelled successfully");
        },
        onError: (err) => {
          toast.error(err.message || "Failed to cancel duty");
        },
      }
    );
  };

  const { data: duties, isLoading } = useDutiesList(
    {
      status: activeTab === "posted" ? "open" : activeTab,
      postedByUserId: activeTab === "posted" && user ? user.id : undefined,
      forUserId: activeTab !== "posted" && user ? user.id : undefined,
    },
    { refetchInterval: 10000, enabled: !!user }
  );

  if (!user) return null;

  return (
    <div className={styles.container}>
      <div className={styles.tabsContainer}>
        <div className={styles.subTabs}>
          <button
            className={`${styles.subTab} ${activeTab === "posted" ? styles.active : ""}`}
            onClick={() => setActiveTab("posted")}
          >
            Posted
          </button>
          <button
            className={`${styles.subTab} ${activeTab === "accepted" ? styles.active : ""}`}
            onClick={() => setActiveTab("accepted")}
          >
            Accepted
          </button>
          <button
            className={`${styles.subTab} ${activeTab === "on_way" ? styles.active : ""}`}
            onClick={() => setActiveTab("on_way")}
          >
            On Way
          </button>
          <button
            className={`${styles.subTab} ${activeTab === "completed" ? styles.active : ""}`}
            onClick={() => setActiveTab("completed")}
          >
            Completed
          </button>
        </div>
      </div>

      <div className={styles.listContainer}>
        {isLoading ? (
          <>
            <Skeleton className={styles.skeletonCard} />
            <Skeleton className={styles.skeletonCard} />
          </>
        ) : !duties || duties.length === 0 ? (
          <div className={styles.emptyState}>
            <ClipboardList size={48} className={styles.emptyIcon} />
            <h3>No Duties Found</h3>
            <p>You have no {activeTab.replace("_", " ")} duties to show here.</p>
          </div>
        ) : (
          duties.map((duty) => (
            <DutyCard
              key={duty.id}
              duty={duty}
              currentUserId={user.id}
              onCancel={activeTab === "posted" ? handleCancel : undefined}
              isCancelling={isCancelling}
              isUserMode={false}
            />
          ))
        )}
      </div>
    </div>
  );
};