import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ArrowLeft, Save, X, Upload, User as UserIcon, Car, FileText } from "lucide-react";
import { toast } from "sonner";

import { useAdminUserProfile, useUpdateAdminUserProfile } from "../helpers/useAdminUserProfile";
import { useCarTypesList } from "../helpers/useCarTypesList";
import { DriverProfile } from "../helpers/DriverProfile";
import { UserRoleArrayValues, ApprovalStatusArrayValues } from "../helpers/schema";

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
import { FileDropzone } from "../components/FileDropzone";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";

import styles from "./admin.users.$userId.module.css";

// Schema matching the endpoint validation
const profileSchema = z.object({
  displayName: z.string().min(1, "Display name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  role: z.enum(UserRoleArrayValues),
  approvalStatus: z.enum(ApprovalStatusArrayValues),
  
  // Photos
  avatarUrl: z.string().optional().nullable(),
  driverPhotoUrl: z.string().optional().nullable(),
  carPhotoUrl: z.string().optional().nullable(),
  
  // Vehicle
  carNumber: z.string().optional().nullable(),
  carBrandName: z.string().optional().nullable(),
  carModelName: z.string().optional().nullable(),
  carTypeId: z.string().optional(), // String for Select, convert to number
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function AdminUserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const parsedUserId = parseInt(userId || "", 10);

  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useAdminUserProfile(parsedUserId);
  const { data: carTypes, isLoading: isLoadingCarTypes } = useCarTypesList();

  if (isNaN(parsedUserId)) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <h2>Invalid User ID</h2>
          <Button asChild variant="outline">
            <Link to="/admin/users">Back to Users</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoadingProfile || isLoadingCarTypes) {
    return <ProfileSkeleton />;
  }

  if (profileError) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <h2>Error loading profile</h2>
          <p>{profileError instanceof Error ? profileError.message : "Unknown error"}</p>
          <Button asChild variant="outline">
            <Link to="/admin/users">Back to Users</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <Button asChild variant="ghost" size="icon-sm">
            <Link to="/admin/users">
              <ArrowLeft size={20} />
            </Link>
          </Button>
          <div>
            <h1 className={styles.title}>Edit User: {profile.displayName}</h1>
            <div className={styles.subtitle}>ID: {profile.id} • {profile.email}</div>
          </div>
        </div>
      </div>

      <AdminProfileForm profile={profile} carTypes={carTypes || []} userId={parsedUserId} />
    </div>
  );
}

function AdminProfileForm({
  profile,
  carTypes,
  userId,
}: {
  profile: DriverProfile;
  carTypes: { id: number; name: string }[];
  userId: number;
}) {
  const updateProfile = useUpdateAdminUserProfile();
  
  const defaultValues: ProfileFormValues = {
    displayName: profile.displayName || "",
    email: profile.email || "",
    phone: profile.phone || "",
    role: profile.role,
    approvalStatus: profile.approvalStatus,
    avatarUrl: profile.avatarUrl || "",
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

  // Helper to convert file to base64
  const handleFileSelect = async (files: File[], fieldName: keyof ProfileFormValues) => {
    if (files.length === 0) return;
    
    const file = files[0];
    const reader = new FileReader();
    
    reader.onloadend = () => {
      const base64String = reader.result as string;
      form.setValues((prev) => ({ ...prev, [fieldName]: base64String }));
      toast.success(`Image loaded for ${fieldName}`);
    };
    
    reader.onerror = () => {
      toast.error("Failed to read file");
    };
    
    reader.readAsDataURL(file);
  };

  const onSubmit = (values: ProfileFormValues) => {
    const payload = {
      userId,
      ...values,
      // Clean up empty strings to null
      avatarUrl: values.avatarUrl || null,
      driverPhotoUrl: values.driverPhotoUrl || null,
      carPhotoUrl: values.carPhotoUrl || null,
      carNumber: values.carNumber || null,
      carBrandName: values.carBrandName || null,
      carModelName: values.carModelName || null,
      carTypeId: values.carTypeId ? parseInt(values.carTypeId, 10) : null,
    };

    updateProfile.mutate(payload);
  };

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
      <form onSubmit={form.handleSubmit(onSubmit)} className={styles.formContent}>
        <Tabs defaultValue="personal" className={styles.tabs}>
          <TabsList>
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="vehicle">Vehicle Details</TabsTrigger>
            <TabsTrigger value="documents">Documents & Photos</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Personal Information</h2>
              </div>

              <div className={styles.gridTwo}>
                <FormItem name="displayName">
                  <FormLabel>Display Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Full Name"
                      value={form.values.displayName}
                      onChange={(e) =>
                        form.setValues((prev) => ({ ...prev, displayName: e.target.value }))
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>

                <FormItem name="email">
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="email@example.com"
                      value={form.values.email}
                      onChange={(e) =>
                        form.setValues((prev) => ({ ...prev, email: e.target.value }))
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
                  <span className={styles.readOnlyLabel}>Wallet Balance</span>
                  <span className={styles.readOnlyValue} style={{ color: "var(--primary)" }}>
                    ${Number(profile.walletBalance).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className={styles.gridTwo}>
                <FormItem name="role">
                  <FormLabel>User Role</FormLabel>
                  <Select
                    value={form.values.role}
                    onValueChange={(val) =>
                      form.setValues((prev) => ({ ...prev, role: val as any }))
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="driver">Driver</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>

                <FormItem name="approvalStatus">
                  <FormLabel>Approval Status</FormLabel>
                  <Select
                    value={form.values.approvalStatus}
                    onValueChange={(val) =>
                      form.setValues((prev) => ({ ...prev, approvalStatus: val as any }))
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="vehicle" className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Vehicle Details</h2>
              </div>

              <div className={styles.gridTwo}>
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
            </div>
          </TabsContent>

          <TabsContent value="documents" className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Documents & Photos</h2>
                <p className={styles.cardDescription}>Upload images directly. They will be converted to base64 and stored.</p>
              </div>

              <div className={styles.photosGrid}>
                {/* Avatar Upload */}
                <div className={styles.photoSection}>
                  <h3 className={styles.photoTitle}>
                    <UserIcon size={16} /> Profile Photo
                  </h3>
                  <div className={styles.previewContainer}>
                    <Avatar className={styles.largeAvatar}>
                      <AvatarImage src={form.values.avatarUrl || ""} />
                      <AvatarFallback className={styles.largeAvatarFallback}>
                        {getInitials(form.values.displayName || "User")}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <FileDropzone
                    accept="image/*"
                    maxFiles={1}
                    maxSize={5 * 1024 * 1024} // 5MB
                    onFilesSelected={(files) => handleFileSelect(files, "avatarUrl")}
                    title="Change Profile Photo"
                    subtitle="Drag & drop or click to upload"
                    className={styles.dropzone}
                  />
                </div>

                {/* Car Photo Upload */}
                <div className={styles.photoSection}>
                  <h3 className={styles.photoTitle}>
                    <Car size={16} /> Vehicle Photo
                  </h3>
                  <div className={styles.previewContainer}>
                    {form.values.carPhotoUrl ? (
                      <img 
                        src={form.values.carPhotoUrl} 
                        alt="Vehicle" 
                        className={styles.previewImage} 
                      />
                    ) : (
                      <div className={styles.placeholderImage}>No vehicle photo</div>
                    )}
                  </div>
                  <FileDropzone
                    accept="image/*"
                    maxFiles={1}
                    maxSize={5 * 1024 * 1024}
                    onFilesSelected={(files) => handleFileSelect(files, "carPhotoUrl")}
                    title="Change Vehicle Photo"
                    subtitle="Drag & drop or click to upload"
                    className={styles.dropzone}
                  />
                </div>

                {/* Driver Document Upload */}
                <div className={styles.photoSection}>
                  <h3 className={styles.photoTitle}>
                    <FileText size={16} /> Driver Document / Aadhaar
                  </h3>
                  <div className={styles.previewContainer}>
                    {form.values.driverPhotoUrl ? (
                      <img 
                        src={form.values.driverPhotoUrl} 
                        alt="Document" 
                        className={styles.previewImage} 
                      />
                    ) : (
                      <div className={styles.placeholderImage}>No document photo</div>
                    )}
                  </div>
                  <FileDropzone
                    accept="image/*"
                    maxFiles={1}
                    maxSize={5 * 1024 * 1024}
                    onFilesSelected={(files) => handleFileSelect(files, "driverPhotoUrl")}
                    title="Change Document"
                    subtitle="Drag & drop or click to upload"
                    className={styles.dropzone}
                  />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className={styles.actions}>
          <Button 
            type="button" 
            variant="ghost" 
            asChild
          >
            <Link to="/admin/users">Cancel</Link>
          </Button>
          <Button 
            type="submit" 
            variant="primary"
            disabled={updateProfile.isPending}
            className={styles.saveButton}
          >
            {updateProfile.isPending ? (
              "Saving..."
            ) : (
              <>
                <Save size={16} /> Save Changes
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
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <Skeleton style={{ width: "12rem", height: "2rem" }} />
          <Skeleton style={{ width: "8rem", height: "1rem" }} />
        </div>
      </div>
      <div className={styles.formContent}>
        <Skeleton style={{ width: "100%", height: "3rem", marginBottom: "1rem" }} />
        <div className={styles.card}>
          <Skeleton style={{ width: "50%", height: "1.5rem", marginBottom: "1rem" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <Skeleton style={{ height: "3rem" }} />
            <Skeleton style={{ height: "3rem" }} />
            <Skeleton style={{ height: "3rem" }} />
            <Skeleton style={{ height: "3rem" }} />
          </div>
        </div>
      </div>
    </div>
  );
}