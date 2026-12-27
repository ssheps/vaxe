import "../../../features/admin/admin.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "../../../features/admin/admin-app";

export const metadata: Metadata = {
  title: "Города · админка vaxe",
  robots: { index: false, follow: false },
};

export default function AdminCitiesPage() {
  return (
    <div className="admin" lang="ru">
      <Suspense>
        <AdminApp />
      </Suspense>
    </div>
  );
}
