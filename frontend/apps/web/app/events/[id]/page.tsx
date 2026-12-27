import "../../../features/city/city.css";
import { notFound } from "next/navigation";
import { EventPage } from "../../../features/events/event-page";
import { DemoTray } from "../../../features/demo/tray";
import { MeProvider } from "../../../features/events/use-me";

/** The address people send to each other. */
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  return (
    <div className="city-preview">
      <MeProvider>
        <EventPage id={id} />
        <DemoTray />
      </MeProvider>
    </div>
  );
}
