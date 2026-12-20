import "../features/city/city.css";
import { LocationEntry } from "../features/city/location-entry";

export default function Home() {
  return (
    <div className="city-preview">
      <LocationEntry />
    </div>
  );
}
