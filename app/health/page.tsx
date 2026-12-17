import type { Metadata } from "next";
import { HealthPage } from "../../components/pages/HealthPage";

export const metadata: Metadata = {
  title: "Health and weather",
  description: "How the weather may affect health in Northern Nigeria: stay-indoors warnings, advice for vulnerable groups and the yearly pattern of weather-related risks.",
};

export default function Page() {
  return <HealthPage />;
}
