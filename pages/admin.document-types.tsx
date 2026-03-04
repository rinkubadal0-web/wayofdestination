import React from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/Button";
import { AdminDocumentTypes } from "../components/AdminDocumentTypes";
import styles from "./admin.document-types.module.css";

export default function AdminDocumentTypesPage() {
  return (
    <div className={styles.pageContainer}>
      <Helmet>
        <title>Document Types | REACH CAB Admin</title>
      </Helmet>

      <div className={styles.headerNav}>
        <Button variant="ghost" size="sm" asChild className={styles.backButton}>
          <Link to="/admin">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </Button>
      </div>

      <AdminDocumentTypes />
    </div>
  );
}