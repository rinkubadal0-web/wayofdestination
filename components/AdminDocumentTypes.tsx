import React, { useState } from "react";
import { 
  FileText, 
  Plus, 
  Edit2, 
  Loader2, 
  Trash2
} from "lucide-react";
import { useAdminDocumentTypes, useUpdateAdminDocumentType } from "../helpers/useAdminDocumentTypes";
import { Input } from "./Input";
import { Button } from "./Button";
import { Switch } from "./Switch";
import { Badge } from "./Badge";
import { Skeleton } from "./Skeleton";
import { Separator } from "./Separator";
import { OutputType as ListOutputType } from "../endpoints/admin/document-types/list_GET.schema";
import styles from "./AdminDocumentTypes.module.css";

type DocumentType = ListOutputType[number];

export const AdminDocumentTypes = () => {
  const { data: documentTypes, isLoading } = useAdminDocumentTypes();
  const updateMutation = useUpdateAdminDocumentType();
  
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    isRequired: boolean;
    isActive: boolean;
    sortOrder: string;
  }>({
    name: "",
    description: "",
    isRequired: true,
    isActive: true,
    sortOrder: "0",
  });

  const handleEdit = (docType: DocumentType) => {
    setEditingId(docType.id);
    setFormData({
      name: docType.name,
      description: docType.description || "",
      isRequired: docType.isRequired,
      isActive: docType.isActive,
      sortOrder: docType.sortOrder.toString(),
    });
    setIsCreating(false);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
      name: "",
      description: "",
      isRequired: true,
      isActive: true,
      sortOrder: "0",
    });
    setIsCreating(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setIsCreating(false);
  };

  const handleSave = async (id?: number) => {
    const sortOrder = parseInt(formData.sortOrder, 10);

    if (!formData.name || isNaN(sortOrder)) return;

    await updateMutation.mutateAsync({
      id, // undefined for create
      name: formData.name,
      description: formData.description || null,
      isRequired: formData.isRequired,
      isActive: formData.isActive,
      sortOrder,
    });

    handleCancel();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this document type?")) return;
    
    await updateMutation.mutateAsync({
      id,
      delete: true,
    });
  };

  const toggleDocTypeActive = async (docType: DocumentType) => {
    await updateMutation.mutateAsync({
      id: docType.id,
      isActive: !docType.isActive,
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
          <FileText size={24} />
        </div>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Document Types</h2>
          <p className={styles.subtitle}>Manage required and optional documents for drivers.</p>
        </div>
      </div>

      <div className={styles.toolbar}>
        <Button onClick={handleCreate} disabled={isCreating || editingId !== null}>
          <Plus size={16} /> Add Document Type
        </Button>
      </div>

      <div className={styles.grid}>
        {isCreating && (
          <div className={`${styles.card} ${styles.editing}`}>
            <div className={styles.cardHeader}>
              <span className={styles.newBadge}>NEW DOCUMENT TYPE</span>
            </div>
            <div className={styles.cardContent}>
              <div className={styles.formGroup}>
                <label>Document Name</label>
                <Input 
                  placeholder="e.g. Driving License" 
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Description</label>
                <Input 
                  placeholder="Short description..." 
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Sort Order</label>
                  <Input 
                    type="number" 
                    placeholder="0" 
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                  />
                </div>
              </div>
              <div className={styles.formRow} style={{ marginTop: '8px', gap: '24px' }}>
                <div className={styles.switchGroup}>
                  <label>Required</label>
                  <Switch 
                    checked={formData.isRequired}
                    onCheckedChange={(c) => setFormData({ ...formData, isRequired: c })}
                  />
                </div>
                <div className={styles.switchGroup}>
                  <label>Active Status</label>
                  <Switch 
                    checked={formData.isActive}
                    onCheckedChange={(c) => setFormData({ ...formData, isActive: c })}
                  />
                </div>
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
                {updateMutation.isPending ? <Loader2 className={styles.spin} size={16} /> : "Create Document"}
              </Button>
            </div>
          </div>
        )}

        {documentTypes?.sort((a, b) => a.sortOrder - b.sortOrder).map((docType) => (
          <div key={docType.id} className={`${styles.card} ${!docType.isActive ? styles.inactive : ''}`}>
            {editingId === docType.id ? (
              // EDIT MODE
              <>
                <div className={styles.cardHeader}>
                  <Badge variant="outline">EDITING #{docType.id}</Badge>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.formGroup}>
                    <label>Document Name</label>
                    <Input 
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Description</label>
                    <Input 
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Sort Order</label>
                      <Input 
                        type="number" 
                        value={formData.sortOrder}
                        onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className={styles.formRow} style={{ marginTop: '8px', gap: '24px' }}>
                    <div className={styles.switchGroup}>
                      <label>Required</label>
                      <Switch 
                        checked={formData.isRequired}
                        onCheckedChange={(c) => setFormData({ ...formData, isRequired: c })}
                      />
                    </div>
                    <div className={styles.switchGroup}>
                      <label>Active Status</label>
                      <Switch 
                        checked={formData.isActive}
                        onCheckedChange={(c) => setFormData({ ...formData, isActive: c })}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.cardActions}>
                  <Button 
                    size="sm" 
                    variant="destructive" 
                    onClick={() => handleDelete(docType.id)}
                    disabled={updateMutation.isPending}
                    className={styles.deleteBtn}
                  >
                    <Trash2 size={16} />
                  </Button>
                  <div className={styles.actionGroup}>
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
                      onClick={() => handleSave(docType.id)}
                      disabled={updateMutation.isPending}
                    >
                      {updateMutation.isPending ? <Loader2 className={styles.spin} size={16} /> : "Save"}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              // VIEW MODE
              <>
                <div className={styles.cardHeader}>
                  <div className={styles.docNameWrapper}>
                    <h3 className={styles.docName}>{docType.name}</h3>
                    <div className={styles.badges}>
                      {docType.isRequired ? (
                        <Badge variant="warning">Required</Badge>
                      ) : (
                        <Badge variant="outline">Optional</Badge>
                      )}
                      {!docType.isActive && <Badge variant="destructive">Inactive</Badge>}
                    </div>
                  </div>
                </div>
                <div className={styles.cardContent}>
                  {docType.description ? (
                    <p className={styles.description}>{docType.description}</p>
                  ) : (
                    <p className={styles.descriptionEmpty}>No description provided.</p>
                  )}
                  <div className={styles.infoRow}>
                    <span className={styles.sortLabel}>Sort Order:</span>
                    <span className={styles.sortValue}>{docType.sortOrder}</span>
                  </div>
                </div>
                <Separator className={styles.separator} />
                <div className={styles.cardFooter}>
                  <div className={styles.switchWrapper}>
                    <Switch 
                      checked={docType.isActive} 
                      onCheckedChange={() => toggleDocTypeActive(docType)}
                      disabled={updateMutation.isPending}
                    />
                    <span className={styles.switchLabelSm}>{docType.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  <Button 
                    size="icon-sm" 
                    variant="ghost" 
                    onClick={() => handleEdit(docType)}
                    disabled={isCreating || editingId !== null}
                    title="Edit Document Type"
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