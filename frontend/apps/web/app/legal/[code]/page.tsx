import "../../../features/city/city.css";
import { notFound } from "next/navigation";
import { LegalPage } from "../../../features/legal/legal-page";

export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!/^(terms|data)$/.test(code)) notFound();
  return (
    <div className="city-preview">
      <LegalPage path={code} />
    </div>
  );
}
