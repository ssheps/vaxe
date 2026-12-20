import "../../../features/documents/documents.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsApp } from "../../../features/documents/documents-app";

export const metadata: Metadata = {
  title: "vaxe-doc",
  robots: { index: false, follow: false },
};

export default function DocumentsPage() {
  return (
    <div className="docs" lang="ru">
      <Suspense>
        <DocumentsApp />
      </Suspense>
    </div>
  );
}
