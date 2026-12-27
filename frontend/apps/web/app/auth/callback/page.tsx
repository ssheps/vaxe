import "../../../features/city/city.css";
import { Suspense } from "react";
import { Callback } from "../../../features/events/callback";

export default function Page() {
  return (
    <div className="city-preview">
      <Suspense>
        <Callback />
      </Suspense>
    </div>
  );
}
