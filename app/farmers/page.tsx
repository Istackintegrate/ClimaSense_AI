import type { Metadata } from "next";
import { FarmersPage } from "../../components/pages/FarmersPage";

export const metadata: Metadata = {
  title: "For farmers",
  description: "Planting, spraying, watering and drying advice from live weather, livestock heat stress and a crop calendar for Katsina, in Hausa and English.",
};

export default function Page() {
  return <FarmersPage />;
}
