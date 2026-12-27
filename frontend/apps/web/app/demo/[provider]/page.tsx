import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProviderPage } from "../../../features/demo/provider-page";

/** Plays the sign-in page of Google or Apple. The server answers it only in the demo. */
export default async function Page({
  params,
}: {
  params: Promise<{ provider: string }>;
}) {
  const { provider } = await params;
  if (provider !== "google" && provider !== "apple") notFound();
  return (
    <Suspense>
      <ProviderPage provider={provider} />
    </Suspense>
  );
}
