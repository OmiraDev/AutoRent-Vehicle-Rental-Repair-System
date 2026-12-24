import { useState } from "react";
import VehiclesPage from "./pages/VehiclesPage";

export default function App() {
  const [route, setRoute] = useState("vehicles");

  function handleNavigate(nextKey) {
    if (typeof nextKey === "string") {
      setRoute(nextKey.replace(/^\//, "") || "vehicles");
    }
  }

  switch (route) {
    case "vehicles":
    default:
      return <VehiclesPage onNavigate={handleNavigate} />;
  }
}
