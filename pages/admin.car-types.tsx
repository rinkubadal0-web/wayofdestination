import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCarTypesList } from "../endpoints/car-types/list_GET.schema";
import { postCreateCarType } from "../endpoints/admin/car-types/create_POST.schema";
import { postUpdateCarType } from "../endpoints/admin/car-types/update_POST.schema";
import { postDeleteCarType } from "../endpoints/admin/car-types/delete_POST.schema";
import { z } from "zod";
import { useForm, Form, FormItem, FormLabel, FormControl, FormMessage } from "../components/Form";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/Dialog";
import { ChevronLeft, Plus, Pencil, Trash2, Car } from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet";
import styles from "./admin.car-types.module.css";

// Schema for creating/updating car type
const carTypeSchema = z.object({
  name: z.string().min(1, "Car type name is required"),
});

export default function AdminCarTypesPage() {
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingCarType, setEditingCarType] = useState<{ id: number; name: string } | null>(null);
  const [deletingCarType, setDeletingCarType] = useState<{ id: number; name: string } | null>(null);

  // Fetch car types
  const { data: carTypes, isFetching, isError, error } = useQuery({
    queryKey: ["car-types", "list"],
    queryFn: () => getCarTypesList(),
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: postCreateCarType,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["car-types", "list"] });
      setIsCreateDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to create car type");
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: postUpdateCarType,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["car-types", "list"] });
      setEditingCarType(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update car type");
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: postDeleteCarType,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["car-types", "list"] });
      setDeletingCarType(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to delete car type");
    },
  });

  return (
    <div className={styles.container}>
      <Helmet>
        <title>Car Types Management | REACH CAB</title>
      </Helmet>

      <header className={styles.header}>
        <div className={styles.headerTop}>
          <Button asChild variant="ghost" size="sm" className={styles.backButton}>
            <Link to="/admin">
              <ChevronLeft size={16} />
              Back to Dashboard
            </Link>
          </Button>
        </div>
        <div className={styles.headerContent}>
          <div>
            <h1 className={styles.title}>Car Types Management</h1>
            <p className={styles.subtitle}>
              Configure vehicle categories available for duties.
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus size={16} /> Add Car Type
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Car Type</DialogTitle>
                <DialogDescription>
                  Create a new vehicle category. This will be available for selection when creating duties.
                </DialogDescription>
              </DialogHeader>
              <CreateCarTypeForm 
                onSubmit={(values) => createMutation.mutate(values)} 
                isPending={createMutation.isPending} 
                onCancel={() => setIsCreateDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.idColumn}>ID</th>
              <th>Name</th>
              <th className={styles.actionsColumn}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isFetching && !carTypes ? (
              // Loading skeletons
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td><Skeleton style={{ width: "2rem", height: "1rem" }} /></td>
                  <td><Skeleton style={{ width: "12rem", height: "1rem" }} /></td>
                  <td className={styles.actionsColumn}>
                    <div className={styles.actions}>
                      <Skeleton style={{ width: "2rem", height: "2rem" }} />
                      <Skeleton style={{ width: "2rem", height: "2rem" }} />
                    </div>
                  </td>
                </tr>
              ))
            ) : isError ? (
              <tr>
                <td colSpan={3} className={styles.errorCell}>
                  Error loading car types: {error instanceof Error ? error.message : "Unknown error"}
                </td>
              </tr>
            ) : carTypes?.length === 0 ? (
              <tr>
                <td colSpan={3} className={styles.emptyCell}>
                  No car types found. Create one to get started.
                </td>
              </tr>
            ) : (
              carTypes?.map((carType) => (
                <tr key={carType.id}>
                  <td className={styles.idColumn}>#{carType.id}</td>
                  <td>
                    <div className={styles.nameCell}>
                      <div className={styles.iconWrapper}>
                        <Car size={16} />
                      </div>
                      <span className={styles.carTypeName}>{carType.name}</span>
                    </div>
                  </td>
                  <td className={styles.actionsColumn}>
                    <div className={styles.actions}>
                      <Button 
                        size="icon-sm" 
                        variant="ghost" 
                        onClick={() => setEditingCarType(carType)}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button 
                        size="icon-sm" 
                        variant="ghost" 
                        className={styles.deleteBtn}
                        onClick={() => setDeletingCarType(carType)}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingCarType} onOpenChange={(open) => !open && setEditingCarType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Car Type</DialogTitle>
            <DialogDescription>
              Update the name of the vehicle category.
            </DialogDescription>
          </DialogHeader>
          {editingCarType && (
            <EditCarTypeForm 
              initialValues={{ name: editingCarType.name }}
              onSubmit={(values) => updateMutation.mutate({ id: editingCarType.id, ...values })}
              isPending={updateMutation.isPending}
              onCancel={() => setEditingCarType(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingCarType} onOpenChange={(open) => !open && setDeletingCarType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Car Type</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deletingCarType?.name}</strong>? 
              This action cannot be undone. You cannot delete a car type if it is currently assigned to any cabs.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeletingCarType(null)}>Cancel</Button>
            <Button 
              variant="destructive" 
              onClick={() => deletingCarType && deleteMutation.mutate({ id: deletingCarType.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Sub-component for Create Form
function CreateCarTypeForm({ 
  onSubmit, 
  isPending, 
  onCancel 
}: { 
  onSubmit: (values: z.infer<typeof carTypeSchema>) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const form = useForm({
    defaultValues: { name: "" },
    schema: carTypeSchema,
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
        <FormItem name="name">
          <FormLabel>Name</FormLabel>
          <FormControl>
            <Input 
              placeholder="e.g. Sedan, SUV, Luxury" 
              value={form.values.name}
              onChange={(e) => form.setValues({ name: e.target.value })}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Creating..." : "Create Car Type"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

// Sub-component for Edit Form
function EditCarTypeForm({ 
  initialValues,
  onSubmit, 
  isPending, 
  onCancel 
}: { 
  initialValues: { name: string };
  onSubmit: (values: z.infer<typeof carTypeSchema>) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const form = useForm({
    defaultValues: initialValues,
    schema: carTypeSchema,
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
        <FormItem name="name">
          <FormLabel>Name</FormLabel>
          <FormControl>
            <Input 
              placeholder="e.g. Sedan, SUV, Luxury" 
              value={form.values.name}
              onChange={(e) => form.setValues({ name: e.target.value })}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}