import "../../../features/documents/documents.css";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { externalAddress } from "../../../features/documents/address";
import { DocumentsApp } from "../../../features/documents/documents-app";

export const metadata: Metadata = {
  title: "vaxe-doc",
  robots: { index: false, follow: false },
};

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const address = externalAddress(
    process.env.VAXE_DOC_URL,
    (await searchParams).id,
  );
  if (address) redirect(address);
  return (
    <div className="docs" lang="ru">
      <Suspense>
        <DocumentsApp />
      </Suspense>
    </div>
  );
}
