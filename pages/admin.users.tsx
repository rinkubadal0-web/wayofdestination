import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminAddFundsDialog } from "../components/AdminAddFundsDialog";
import { AdminDeductFundsDialog } from "../components/AdminDeductFundsDialog";
import { 
  getAdminUsersList, 
  InputType as ListInputType 
} from "../endpoints/admin/users/list_GET.schema";
import { postApproveUser } from "../endpoints/admin/users/approve_POST.schema";
import { postRejectUser } from "../endpoints/admin/users/reject_POST.schema";
import { User } from "../helpers/User";
import { ApprovalStatus, UserRole } from "../helpers/schema";
import { useDebounce } from "../helpers/useDebounce";
import {
  ChevronLeft, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  MoreHorizontal,
  ChevronRight,
  ChevronLeft as ChevronLeftIcon,
  Wallet,
  MinusCircle,
  Edit,
} from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { Badge } from "../components/Badge";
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
import { toast } from "sonner";
import { Helmet } from "react-helmet";
import styles from "./admin.users.module.css";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  
  // State for filters and pagination
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for adding funds
  const [fundUser, setFundUser] = useState<User | null>(null);
  const [isFundDialogOpen, setIsFundDialogOpen] = useState(false);

  // Dialog state for deducting funds
  const [deductUser, setDeductUser] = useState<User | null>(null);
  const [isDeductDialogOpen, setIsDeductDialogOpen] = useState(false);
  
  // Debounce search query to avoid excessive API calls
  const debouncedSearch = useDebounce(searchQuery, 500);

  // Query params construction
  const queryParams: ListInputType = {
    page,
    pageSize: 10,
    search: debouncedSearch || undefined,
    role: roleFilter !== "all" ? roleFilter : undefined,
    approvalStatus: statusFilter !== "all" ? statusFilter : undefined,
  };

  // Fetch users
  const { data, isFetching, isError, error } = useQuery({
    queryKey: ["admin", "users", "list", queryParams],
    queryFn: () => getAdminUsersList(queryParams),
    placeholderData: (prev) => prev, // Keep previous data while fetching new page
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: postApproveUser,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "users", "list"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to approve user");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: postRejectUser,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "users", "list"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to reject user");
    },
  });

  // Handlers
  const handleApprove = (userId: number) => {
    approveMutation.mutate({ userId });
  };

  const handleReject = (userId: number) => {
    rejectMutation.mutate({ userId });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1); // Reset to first page on search
  };

  const handleRoleChange = (value: string) => {
    setRoleFilter(value as UserRole | "all");
    setPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value as ApprovalStatus | "all");
    setPage(1);
  };

  const handleOpenAddFunds = (user: User) => {
    setFundUser(user);
    setIsFundDialogOpen(true);
  };

  const handleOpenDeductFunds = (user: User) => {
    setDeductUser(user);
    setIsDeductDialogOpen(true);
  };

  // Helper to render status badge
  const renderStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case "approved":
        return <Badge variant="success">Approved</Badge>;
      case "pending":
        return <Badge variant="warning">Pending</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Helper to render role badge
  const renderRoleBadge = (role: UserRole) => {
    switch (role) {
      case "admin":
        return <Badge variant="destructive">Admin</Badge>; // Admin gets special color
      case "driver":
        return <Badge variant="secondary">Driver</Badge>;
      case "owner":
        return <Badge variant="outline">Owner</Badge>;
      default:
        return <Badge>{role}</Badge>;
    }
  };

  return (
    <div className={styles.container}>
      <Helmet>
        <title>User Management | REACH CAB</title>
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
          <h1 className={styles.title}>User Management</h1>
          <p className={styles.subtitle}>
            Manage drivers, owners, and system access permissions.
          </p>
        </div>
      </header>

      <section className={styles.controls}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <Input 
            placeholder="Search by name, email or phone..." 
            value={searchQuery}
            onChange={handleSearchChange}
            className={styles.searchInput}
          />
        </div>
        
        <div className={styles.filters}>
          <div className={styles.filterItem}>
            <span className={styles.filterLabel}>Role:</span>
            <Select value={roleFilter} onValueChange={handleRoleChange}>
              <SelectTrigger className={styles.selectTrigger}>
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="driver">Driver</SelectItem>
                  <SelectItem value="owner">Owner</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className={styles.filterItem}>
            <span className={styles.filterLabel}>Status:</span>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger className={styles.selectTrigger}>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>User</th>
              <th>Contact</th>
              <th>Vehicle</th>
              <th>Role</th>
              <th>Status</th>
              <th className={styles.alignRight}>Wallet</th>
              <th className={styles.alignRight}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isFetching && !data ? (
              // Loading skeletons
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td>
                    <div className={styles.userCell}>
                      <Skeleton className={styles.avatarSkeleton} />
                      <div className={styles.userInfo}>
                        <Skeleton style={{ width: "120px", height: "1rem" }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className={styles.contactInfo}>
                      <Skeleton style={{ width: "150px", height: "0.875rem", marginBottom: "4px" }} />
                      <Skeleton style={{ width: "100px", height: "0.875rem" }} />
                    </div>
                  </td>
                  <td>
                    <div className={styles.contactInfo}>
                      <Skeleton style={{ width: "120px", height: "0.875rem", marginBottom: "4px" }} />
                      <Skeleton style={{ width: "80px", height: "0.75rem" }} />
                    </div>
                  </td>
                  <td><Skeleton style={{ width: "60px", height: "1.5rem", borderRadius: "999px" }} /></td>
                  <td><Skeleton style={{ width: "80px", height: "1.5rem", borderRadius: "999px" }} /></td>
                  <td className={styles.alignRight}><Skeleton style={{ width: "60px", height: "1rem", marginLeft: "auto" }} /></td>
                  <td className={styles.alignRight}><Skeleton style={{ width: "80px", height: "2rem", marginLeft: "auto" }} /></td>
                </tr>
              ))
            ) : isError ? (
              <tr>
                <td colSpan={7} className={styles.errorCell}>
                  Error loading users: {error instanceof Error ? error.message : "Unknown error"}
                </td>
              </tr>
            ) : data?.users.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.emptyCell}>
                  No users found matching your criteria.
                </td>
              </tr>
            ) : (
              data?.users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt={user.displayName} />
                        ) : (
                          <div className={styles.avatarFallback}>
                            {user.displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className={styles.userInfo}>
                        <span className={styles.userName}>{user.displayName}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className={styles.contactInfo}>
                      <span className={styles.email}>{user.email}</span>
                      {user.phone && <span className={styles.phone}>{user.phone}</span>}
                    </div>
                  </td>
                  <td>
                    {user.carBrandName || user.carModelName || user.carNumber ? (
                      <div className={styles.vehicleInfo}>
                        <span className={styles.carName}>
                          {user.carBrandName} {user.carModelName}
                        </span>
                        {user.carNumber && (
                          <span className={styles.carNumber}>{user.carNumber}</span>
                        )}
                      </div>
                    ) : (
                      <span className={styles.mutedText}>-</span>
                    )}
                  </td>
                  <td>{renderRoleBadge(user.role)}</td>
                  <td>{renderStatusBadge(user.approvalStatus)}</td>
                  <td className={styles.alignRight}>
                    <span className={styles.walletBalance}>₹{user.walletBalance}</span>
                  </td>
                  <td className={styles.alignRight}>
                    <div className={styles.actions}>
                      <Button
                        asChild
                        size="icon-sm"
                        variant="ghost"
                        className={styles.actionBtn}
                        title="Edit Profile"
                      >
                        <Link to={`/admin/users/${user.id}`}>
                          <Edit size={18} />
                        </Link>
                      </Button>

                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className={styles.actionBtn}
                        title="Add Funds"
                        onClick={() => handleOpenAddFunds(user)}
                      >
                        <Wallet size={18} />
                      </Button>

                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className={styles.rejectBtn}
                        title="Deduct Funds"
                        onClick={() => handleOpenDeductFunds(user)}
                      >
                        <MinusCircle size={18} />
                      </Button>

                      {user.approvalStatus === "pending" && (
                        <>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="icon-sm" variant="ghost" className={styles.approveBtn} title="Approve">
                                <CheckCircle size={18} />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Approve User</DialogTitle>
                                <DialogDescription>
                                  Are you sure you want to approve <strong>{user.displayName}</strong>? 
                                  They will gain access to the platform immediately.
                                </DialogDescription>
                              </DialogHeader>
                              <DialogFooter>
                                <Button variant="secondary" onClick={(e) => {
                                  // Close dialog logic is handled by Radix UI usually, but we can just let the user click cancel
                                  // or click outside. For the confirm button, we trigger mutation.
                                  // Note: Radix Dialog Close is usually needed for the cancel button to work without extra logic.
                                  // But here we just use the mutation.
                                }}>Cancel</Button>
                                <Button 
                                  variant="primary" 
                                  onClick={() => handleApprove(user.id)}
                                  disabled={approveMutation.isPending}
                                >
                                  {approveMutation.isPending ? "Approving..." : "Confirm Approve"}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="icon-sm" variant="ghost" className={styles.rejectBtn} title="Reject">
                                <XCircle size={18} />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Reject User</DialogTitle>
                                <DialogDescription>
                                  Are you sure you want to reject <strong>{user.displayName}</strong>?
                                  They will not be able to access the platform.
                                </DialogDescription>
                              </DialogHeader>
                              <DialogFooter>
                                <Button variant="secondary">Cancel</Button>
                                <Button 
                                  variant="destructive" 
                                  onClick={() => handleReject(user.id)}
                                  disabled={rejectMutation.isPending}
                                >
                                  {rejectMutation.isPending ? "Rejecting..." : "Confirm Reject"}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className={styles.pagination}>
          <div className={styles.paginationInfo}>
            Showing {(data.page - 1) * data.pageSize + 1} to {Math.min(data.page * data.pageSize, data.total)} of {data.total} users
          </div>
          <div className={styles.paginationControls}>
            <Button 
              variant="outline" 
              size="sm" 
              disabled={page === 1 || isFetching}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              <ChevronLeftIcon size={16} /> Previous
            </Button>
            <span className={styles.pageNumber}>Page {page} of {data.totalPages}</span>
            <Button 
              variant="outline" 
              size="sm" 
              disabled={page === data.totalPages || isFetching}
              onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
            >
              Next <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      )}

      <AdminAddFundsDialog
        user={fundUser}
        open={isFundDialogOpen}
        onOpenChange={setIsFundDialogOpen}
      />

      <AdminDeductFundsDialog
        user={deductUser}
        open={isDeductDialogOpen}
        onOpenChange={setIsDeductDialogOpen}
      />
    </div>
  );
}