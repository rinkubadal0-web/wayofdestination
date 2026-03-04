import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { ChevronLeft } from "lucide-react";
import { Button } from "../components/Button";
import { AdminSubscriptionPlans } from "../components/AdminSubscriptionPlans";
import styles from "./admin.subscription-plans.module.css";

export default function AdminSubscriptionPlansPage() {
  return (
    <div className={styles.container}>
      <Helmet>
        <title>Subscription Plans | REACH CAB</title>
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
      </header>

      <AdminSubscriptionPlans />
    </div>
  );
}