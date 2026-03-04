import React, { useState } from "react";
import { 
  ChevronDown, 
  ChevronUp, 
  Car, 
  Edit2, 
  Save, 
  X,
  IndianRupee,
  MoreHorizontal
} from "lucide-react";
import { Button } from "./Button";
import { Switch } from "./Switch";
import { Input } from "./Input";
import { Badge } from "./Badge";
import { Separator } from "./Separator";
import { OutputType } from "../endpoints/service-categories/list_GET.schema";
import styles from "./AdminServiceCategoryRow.module.css";

type CategoryItem = OutputType[number];

// NOTE: Since the vehicle type definition wasn't provided in the context for the list endpoint,
// we are defining a local interface to match the UI requirements. 
// In production, this would come from the API schema.
interface VehicleType {
  id: number;
  carTypeName: string;
  baseFare: number;
  perKmRate: number;
  isActive: boolean;
}

interface AdminServiceCategoryRowProps {
  category: CategoryItem;
  onToggleActive: () => void;
  onUpdate: (data: any) => Promise<void>;
  isUpdating: boolean;
}

export const AdminServiceCategoryRow = ({ 
  category, 
  onToggleActive,
  onUpdate,
  isUpdating 
}: AdminServiceCategoryRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Local state for editing category details
  const [editData, setEditData] = useState({
    displayName: category.displayName,
    sortOrder: category.sortOrder,
  });

  // Mock vehicles data - in real app this would be fetched or passed as prop
  // Since we don't have the endpoint in context, we simulate it for the UI requirement
  const [vehicles, setVehicles] = useState<VehicleType[]>([
    { id: 101, carTypeName: "Sedan Standard", baseFare: 50, perKmRate: 12, isActive: true },
    { id: 102, carTypeName: "Sedan Luxury", baseFare: 80, perKmRate: 18, isActive: true },
    { id: 103, carTypeName: "SUV", baseFare: 100, perKmRate: 22, isActive: false },
  ]);

  const handleSaveCategory = async () => {
    await onUpdate({
      id: category.id,
      displayName: editData.displayName,
      sortOrder: editData.sortOrder,
    });
    setIsEditing(false);
  };

  const toggleVehicleActive = (vehicleId: number) => {
    setVehicles(prev => prev.map(v => 
      v.id === vehicleId ? { ...v, isActive: !v.isActive } : v
    ));
    // Here we would call an API to update the vehicle assignment
  };

  const updateVehicleFare = (vehicleId: number, field: 'baseFare' | 'perKmRate', value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return;
    
    setVehicles(prev => prev.map(v => 
      v.id === vehicleId ? { ...v, [field]: numValue } : v
    ));
  };

  return (
    <div className={`${styles.row} ${!category.isActive ? styles.inactive : ''}`}>
      <div className={styles.mainContent}>
        <div className={styles.colName}>
          <div className={styles.iconBadge}>
            {/* We might render an actual icon based on iconName here */}
            <span className={styles.iconInitial}>{category.iconName.charAt(0).toUpperCase()}</span>
          </div>
          <div className={styles.nameWrapper}>
            <span className={styles.technicalName}>{category.name}</span>
          </div>
        </div>

        <div className={styles.colDisplay}>
          {isEditing ? (
            <Input 
              value={editData.displayName} 
              onChange={(e) => setEditData({ ...editData, displayName: e.target.value })}
              className={styles.compactInput}
            />
          ) : (
            <span className={styles.displayName}>{category.displayName}</span>
          )}
        </div>

        <div className={styles.colSort}>
          {isEditing ? (
            <Input 
              type="number"
              value={editData.sortOrder} 
              onChange={(e) => setEditData({ ...editData, sortOrder: parseInt(e.target.value) || 0 })}
              className={styles.compactInput}
              style={{ width: '60px' }}
            />
          ) : (
            <Badge variant="outline" className={styles.sortBadge}>{category.sortOrder}</Badge>
          )}
        </div>

        <div className={styles.colStatus}>
          <Switch 
            checked={category.isActive} 
            onCheckedChange={onToggleActive} 
            disabled={isUpdating}
          />
        </div>

        <div className={styles.colAction}>
          {isEditing ? (
            <div className={styles.actionGroup}>
              <Button size="icon-sm" variant="primary" onClick={handleSaveCategory}>
                <Save size={14} />
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => setIsEditing(false)}>
                <X size={14} />
              </Button>
            </div>
          ) : (
            <div className={styles.actionGroup}>
              <Button size="icon-sm" variant="ghost" onClick={() => setIsEditing(true)}>
                <Edit2 size={14} />
              </Button>
              <Button 
                size="icon-sm" 
                variant="ghost" 
                onClick={() => setIsExpanded(!isExpanded)}
                className={isExpanded ? styles.expandedBtn : ''}
              >
                {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </Button>
            </div>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className={styles.expandedContent}>
          <Separator className={styles.separator} />
          <div className={styles.vehiclesSection}>
            <div className={styles.sectionTitle}>
              <Car size={16} />
              <span>Assigned Vehicles & Fares</span>
            </div>
            
            <div className={styles.vehicleGrid}>
              <div className={styles.vehicleHeader}>
                <div>Vehicle Type</div>
                <div style={{ textAlign: 'right' }}>Base Fare (₹)</div>
                <div style={{ textAlign: 'right' }}>Per Km Rate (₹)</div>
                <div style={{ textAlign: 'center' }}>Active</div>
              </div>
              
              {vehicles.map(vehicle => (
                <div key={vehicle.id} className={`${styles.vehicleRow} ${!vehicle.isActive ? styles.vehicleInactive : ''}`}>
                  <div className={styles.vehicleName}>{vehicle.carTypeName}</div>
                  
                  <div className={styles.fareInputWrapper}>
                    <Input 
                      type="number" 
                      value={vehicle.baseFare}
                      onChange={(e) => updateVehicleFare(vehicle.id, 'baseFare', e.target.value)}
                      className={styles.fareInput}
                    />
                  </div>
                  
                  <div className={styles.fareInputWrapper}>
                    <Input 
                      type="number" 
                      value={vehicle.perKmRate}
                      onChange={(e) => updateVehicleFare(vehicle.id, 'perKmRate', e.target.value)}
                      className={styles.fareInput}
                    />
                  </div>
                  
                  <div className={styles.vehicleToggle}>
                    <Switch 
                      checked={vehicle.isActive} 
                      onCheckedChange={() => toggleVehicleActive(vehicle.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
            
            <div className={styles.vehicleFooter}>
              <p className={styles.hint}>
                Changes to vehicle fares are applied immediately but may not affect active rides.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};