import "../../../../features/city/city.css";
import { notFound } from "next/navigation";
import { LegalPage } from "../../../../features/legal/legal-page";

export default async function Page({
  params,
}: {
  params: Promise<{ code: string; version: string }>;
}) {
  const { code, version } = await params;
  if (!/^(terms|data)$/.test(code) || !/^[1-9]\d{0,5}$/.test(version))
    notFound();
  return (
    <div className="city-preview">
      <LegalPage path={code + "/" + version} />
    </div>
  );
}
