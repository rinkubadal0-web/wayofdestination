import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { ChevronLeft } from "lucide-react";
import { Button } from "../components/Button";
import { AdminServiceCategories } from "../components/AdminServiceCategories";
import styles from "./admin.service-categories.module.css";

export default function AdminServiceCategoriesPage() {
  return (
    <div className={styles.container}>
      <Helmet>
        <title>Service Categories | REACH CAB</title>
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

      <AdminServiceCategories />
    </div>
  );
}