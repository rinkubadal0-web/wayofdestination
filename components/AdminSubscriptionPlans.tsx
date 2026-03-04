import React, { useState } from "react";
import { 
  CreditCard, 
  Plus, 
  Check, 
  X, 
  Edit2, 
  Loader2, 
  Clock, 
  IndianRupee 
} from "lucide-react";
import { useAdminSubscriptionPlans, useUpdateSubscriptionPlan, useSubscriptionStatus } from "../helpers/useSubscription";
import { Input } from "./Input";
import { Button } from "./Button";
import { Switch } from "./Switch";
import { Badge } from "./Badge";
import { Skeleton } from "./Skeleton";
import { Separator } from "./Separator";
import { OutputType } from "../endpoints/admin/subscription-plans/list_GET.schema";
import styles from "./AdminSubscriptionPlans.module.css";

type Plan = OutputType[number];

export const AdminSubscriptionPlans = () => {
  const { data: plans, isLoading: isPlansLoading } = useAdminSubscriptionPlans();
  const { data: status, isLoading: isStatusLoading } = useSubscriptionStatus();
  const updateMutation = useUpdateSubscriptionPlan();
  
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    price: string;
    durationHours: string;
    description: string;
    isActive: boolean;
  }>({
    name: "",
    price: "",
    durationHours: "",
    description: "",
    isActive: true,
  });

  const isLoading = isPlansLoading || isStatusLoading;

  const handleEdit = (plan: Plan) => {
    setEditingId(plan.id);
    setFormData({
      name: plan.name,
      price: plan.price.toString(),
      durationHours: plan.durationHours.toString(),
      description: plan.description || "",
      isActive: plan.isActive,
    });
    setIsCreating(false);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
      name: "",
      price: "",
      durationHours: "24",
      description: "",
      isActive: true,
    });
    setIsCreating(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setIsCreating(false);
  };

  const handleSave = async (id?: number) => {
    const price = parseFloat(formData.price);
    const durationHours = parseInt(formData.durationHours);

    if (!formData.name || isNaN(price) || isNaN(durationHours)) return;

    await updateMutation.mutateAsync({
      id, // undefined for create
      name: formData.name,
      price,
      durationHours,
      description: formData.description,
      isActive: formData.isActive,
    });

    handleCancel();
  };

  const toggleMasterSwitch = async (checked: boolean) => {
    await updateMutation.mutateAsync({
      subscriptionEnabled: checked,
    });
  };

  const togglePlanActive = async (plan: Plan) => {
    await updateMutation.mutateAsync({
      id: plan.id,
      isActive: !plan.isActive,
    });
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Skeleton className={styles.headerIconSkeleton} />
          <div className={styles.headerContent}>
            <Skeleton style={{ width: "200px", height: "24px", marginBottom: "8px" }} />
            <Skeleton style={{ width: "300px", height: "16px" }} />
          </div>
        </div>
        <div className={styles.grid}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className={styles.cardSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <CreditCard size={24} />
        </div>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Subscription Plans</h2>
          <p className={styles.subtitle}>Manage driver subscription packages and pricing.</p>
        </div>
        <div className={styles.masterSwitch}>
          <span className={styles.switchLabel}>
            Subscriptions {status?.subscriptionEnabled ? "Enabled" : "Disabled"}
          </span>
          <Switch 
            checked={status?.subscriptionEnabled ?? false} 
            onCheckedChange={toggleMasterSwitch} 
          />
        </div>
      </div>

      <div className={styles.toolbar}>
        <Button onClick={handleCreate} disabled={isCreating || editingId !== null}>
          <Plus size={16} /> Create New Plan
        </Button>
      </div>

      <div className={styles.grid}>
        {isCreating && (
          <div className={`${styles.card} ${styles.editing}`}>
            <div className={styles.cardHeader}>
              <span className={styles.newBadge}>NEW PLAN</span>
            </div>
            <div className={styles.cardContent}>
              <div className={styles.formGroup}>
                <label>Plan Name</label>
                <Input 
                  placeholder="e.g. Daily Pass" 
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Price (₹)</label>
                  <Input 
                    type="number" 
                    placeholder="0" 
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Duration (Hours)</label>
                  <Input 
                    type="number" 
                    placeholder="24" 
                    value={formData.durationHours}
                    onChange={(e) => setFormData({ ...formData, durationHours: e.target.value })}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>Description</label>
                <Input 
                  placeholder="Short description..." 
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
            <div className={styles.cardActions}>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={handleCancel}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button 
                size="sm" 
                onClick={() => handleSave()}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? <Loader2 className={styles.spin} size={16} /> : "Create Plan"}
              </Button>
            </div>
          </div>
        )}

        {plans?.map((plan) => (
          <div key={plan.id} className={`${styles.card} ${!plan.isActive ? styles.inactive : ''}`}>
            {editingId === plan.id ? (
              // EDIT MODE
              <>
                <div className={styles.cardHeader}>
                  <Badge variant="outline">EDITING #{plan.id}</Badge>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.formGroup}>
                    <label>Plan Name</label>
                    <Input 
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Price (₹)</label>
                      <Input 
                        type="number" 
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Duration (Hours)</label>
                      <Input 
                        type="number" 
                        value={formData.durationHours}
                        onChange={(e) => setFormData({ ...formData, durationHours: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className={styles.formGroup}>
                    <label>Description</label>
                    <Input 
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  <div className={styles.formRow} style={{ alignItems: 'center', marginTop: '8px' }}>
                    <span className={styles.label}>Active Status</span>
                    <Switch 
                      checked={formData.isActive}
                      onCheckedChange={(c) => setFormData({ ...formData, isActive: c })}
                    />
                  </div>
                </div>
                <div className={styles.cardActions}>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={handleCancel}
                    disabled={updateMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => handleSave(plan.id)}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? <Loader2 className={styles.spin} size={16} /> : "Save Changes"}
                  </Button>
                </div>
              </>
            ) : (
              // VIEW MODE
              <>
                <div className={styles.cardHeader}>
                  <div className={styles.planNameWrapper}>
                    <h3 className={styles.planName}>{plan.name}</h3>
                    {!plan.isActive && <Badge variant="destructive">Inactive</Badge>}
                  </div>
                  <div className={styles.planPrice}>
                    <span className={styles.currency}>₹</span>{plan.price}
                  </div>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.infoRow}>
                    <Clock size={14} className={styles.infoIcon} />
                    <span>{plan.durationHours} Hours</span>
                  </div>
                  {plan.description && (
                    <p className={styles.description}>{plan.description}</p>
                  )}
                </div>
                <Separator className={styles.separator} />
                <div className={styles.cardFooter}>
                  <div className={styles.switchWrapper}>
                    <Switch 
                      checked={plan.isActive} 
                      onCheckedChange={() => togglePlanActive(plan)}
                      disabled={updateMutation.isPending}
                    />
                    <span className={styles.switchLabelSm}>{plan.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  <Button 
                    size="icon-sm" 
                    variant="ghost" 
                    onClick={() => handleEdit(plan)}
                    disabled={isCreating || editingId !== null}
                    title="Edit Plan"
                  >
                    <Edit2 size={16} />
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};