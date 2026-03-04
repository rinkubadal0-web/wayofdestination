import React, { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { ArrowLeft, Car, Upload, Save, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import { useDriverProfile, useUpdateDriverProfile } from "../helpers/useDriverProfile";
import { useCarTypesList } from "../helpers/useCarTypesList";
import { DriverProfile } from "../helpers/DriverProfile";
import { ProfileCarTypesSection } from "../components/ProfileCarTypesSection";

import { Button } from "../components/Button";
import { Input } from "../components/Input";
import {
  Form,
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "../components/Form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/Select";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Skeleton } from "../components/Skeleton";
import { Badge } from "../components/Badge";

import styles from "./profile.module.css";

// Schema matching the endpoint validation
const profileSchema = z.object({
  displayName: z.string().min(1, "Display name is required"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  driverPhotoUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  carPhotoUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  carNumber: z.string().min(1, "Car number is required").optional().or(z.literal("")),
  carBrandName: z.string().min(1, "Car brand is required").optional().or(z.literal("")),
  carModelName: z.string().min(1, "Car model is required").optional().or(z.literal("")),
  carTypeId: z.string().optional(), // We use string for Select value, convert to number on submit
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useDriverProfile();
  const { data: carTypes, isLoading: isLoadingCarTypes } = useCarTypesList();

  if (isLoadingProfile || isLoadingCarTypes) {
    return <ProfileSkeleton />;
  }

  if (profileError) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Error loading profile</h2>
          <p>{profileError instanceof Error ? profileError.message : "Unknown error"}</p>
          <Button asChild variant="outline">
            <Link to="/">Go Back</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button asChild variant="ghost" size="icon-sm">
          <Link to="/">
            <ArrowLeft size={20} />
          </Link>
        </Button>
        <h1>My Profile</h1>
      </div>

      <ProfileForm profile={profile} carTypes={carTypes || []} />
      
      <ProfileCarTypesSection />
    </div>
  );
}

function ProfileForm({
  profile,
  carTypes,
}: {
  profile: DriverProfile;
  carTypes: { id: number; name: string }[];
}) {
  const updateProfile = useUpdateDriverProfile();
  
  const defaultValues: ProfileFormValues = {
    displayName: profile.displayName || "",
    phone: profile.phone || "",
    driverPhotoUrl: profile.driverPhotoUrl || "",
    carPhotoUrl: profile.carPhotoUrl || "",
    carNumber: profile.carNumber || "",
    carBrandName: profile.carBrandName || "",
    carModelName: profile.carModelName || "",
    carTypeId: profile.carTypeId ? String(profile.carTypeId) : undefined,
  };

  const form = useForm({
    defaultValues,
    schema: profileSchema,
  });

  const handleReset = () => {
    form.setValues(defaultValues);
    toast.info("Form reset to original values");
  };

  const onSubmit = (values: ProfileFormValues) => {
    const payload = {
      ...values,
      // Convert empty strings to null for optional fields if needed, 
      // or just pass them as is if the backend handles empty strings.
      // The schema allows optional/nullable, so let's clean up empty strings to null for cleaner DB
      driverPhotoUrl: values.driverPhotoUrl || null,
      carPhotoUrl: values.carPhotoUrl || null,
      carNumber: values.carNumber || null,
      carBrandName: values.carBrandName || null,
      carModelName: values.carModelName || null,
      carTypeId: values.carTypeId ? parseInt(values.carTypeId, 10) : null,
    };

    updateProfile.mutate(payload, {
      onSuccess: () => {
        // Form values are already updated, but we can re-sync if needed
      }
    });
  };

  // Helper to get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={styles.content}>
        {/* Section 1: Personal Info */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Personal Information</h2>
          </div>

          <div className={styles.avatarSection}>
            <Avatar className={styles.avatar}>
              <AvatarImage src={form.values.driverPhotoUrl || ""} alt={form.values.displayName} />
              <AvatarFallback className={styles.avatarFallback}>
                {getInitials(form.values.displayName || "Driver")}
              </AvatarFallback>
            </Avatar>
            
            <FormItem name="driverPhotoUrl" style={{ width: "100%" }}>
              <FormLabel>Profile Photo URL</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://example.com/my-photo.jpg"
                  value={form.values.driverPhotoUrl || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({ ...prev, driverPhotoUrl: e.target.value }))
                  }
                />
              </FormControl>
              <FormDescription>
                Paste a direct link to your photo from an image hosting service.
              </FormDescription>
              <FormMessage />
            </FormItem>
          </div>

          <FormItem name="displayName">
            <FormLabel>Display Name</FormLabel>
            <FormControl>
              <Input
                placeholder="Your Name"
                value={form.values.displayName}
                onChange={(e) =>
                  form.setValues((prev) => ({ ...prev, displayName: e.target.value }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="phone">
            <FormLabel>Phone Number</FormLabel>
            <FormControl>
              <Input
                placeholder="+1234567890"
                value={form.values.phone}
                onChange={(e) =>
                  form.setValues((prev) => ({ ...prev, phone: e.target.value }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <div className={styles.readOnlyField}>
            <span className={styles.readOnlyLabel}>Email Address</span>
            <span className={styles.readOnlyValue}>{profile.email}</span>
          </div>

          <div className={styles.readOnlyField}>
            <span className={styles.readOnlyLabel}>Wallet Balance</span>
            <span className={styles.readOnlyValue} style={{ color: "var(--primary)" }}>
              ${Number(profile.walletBalance).toFixed(2)}
            </span>
          </div>

          <div className={styles.readOnlyField}>
            <span className={styles.readOnlyLabel}>Account Status</span>
            <div className={styles.badges}>
              <Badge variant="outline">{profile.role}</Badge>
              <Badge 
                variant={
                  profile.approvalStatus === "approved" ? "success" : 
                  profile.approvalStatus === "rejected" ? "destructive" : "secondary"
                }
              >
                {profile.approvalStatus}
              </Badge>
            </div>
          </div>
        </div>

        {/* Section 2: Vehicle Details */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Vehicle Details</h2>
          </div>

          <div className={styles.carPhotoSection}>
            <div className={styles.carPhotoContainer}>
              {form.values.carPhotoUrl ? (
                <img 
                  src={form.values.carPhotoUrl} 
                  alt="Vehicle" 
                  className={styles.carPhoto}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.removeAttribute('style');
                  }}
                />
              ) : null}
              <div 
                className={styles.carPhotoPlaceholder}
                style={form.values.carPhotoUrl ? { display: 'none' } : {}}
              >
                <Car size={48} />
                <span>No vehicle photo</span>
              </div>
            </div>

            <FormItem name="carPhotoUrl">
              <FormLabel>Car Photo URL</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://example.com/car-photo.jpg"
                  value={form.values.carPhotoUrl || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({ ...prev, carPhotoUrl: e.target.value }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </div>

          <FormItem name="carNumber">
            <FormLabel>Registration Number</FormLabel>
            <FormControl>
              <Input
                placeholder="e.g. KA-01-AB-1234"
                value={form.values.carNumber || ""}
                onChange={(e) =>
                  form.setValues((prev) => ({ ...prev, carNumber: e.target.value }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
            <FormItem name="carBrandName">
              <FormLabel>Brand</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Toyota"
                  value={form.values.carBrandName || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({ ...prev, carBrandName: e.target.value }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>

            <FormItem name="carModelName">
              <FormLabel>Model</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Innova"
                  value={form.values.carModelName || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({ ...prev, carModelName: e.target.value }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </div>

          <FormItem name="carTypeId">
            <FormLabel>Car Type</FormLabel>
            <Select
              value={form.values.carTypeId}
              onValueChange={(val) =>
                form.setValues((prev) => ({ ...prev, carTypeId: val }))
              }
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select car type" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {carTypes.map((type) => (
                  <SelectItem key={type.id} value={String(type.id)}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>

          <div className={styles.helperText}>
            Note: Please ensure all vehicle details match your registration documents.
          </div>
        </div>

        {/* Warning Banner about Re-approval */}
        <div className={styles.warningBanner}>
          <AlertTriangle size={20} />
          <span>
            <strong>Important:</strong> Any changes to your profile will require re-approval from an administrator before you can continue using all features.
          </span>
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          <Button 
            type="button" 
            variant="ghost" 
            onClick={handleReset}
            disabled={updateProfile.isPending}
          >
            <X size={16} /> Cancel Changes
          </Button>
          <Button 
            type="submit" 
            variant="primary"
            disabled={updateProfile.isPending}
          >
            {updateProfile.isPending ? (
              "Saving..."
            ) : (
              <>
                <Save size={16} /> Save Profile
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function ProfileSkeleton() {
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Skeleton style={{ width: "2rem", height: "2rem" }} />
        <Skeleton style={{ width: "12rem", height: "2rem" }} />
      </div>
      <div className={styles.content}>
        <div className={`${styles.card} ${styles.skeletonCard}`}>
          <Skeleton style={{ width: "50%", height: "1.5rem", marginBottom: "1rem" }} />
          <Skeleton className={styles.skeletonAvatar} />
          <Skeleton className={styles.skeletonInput} />
          <Skeleton className={styles.skeletonInput} />
          <Skeleton className={styles.skeletonInput} />
        </div>
        <div className={`${styles.card} ${styles.skeletonCard}`}>
          <Skeleton style={{ width: "50%", height: "1.5rem", marginBottom: "1rem" }} />
          <Skeleton className={styles.skeletonPhoto} />
          <Skeleton className={styles.skeletonInput} />
          <Skeleton className={styles.skeletonInput} />
          <Skeleton className={styles.skeletonInput} />
        </div>
      </div>
    </div>
  );
}