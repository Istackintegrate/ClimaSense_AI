import type { Metadata } from "next";
import { PartnerPage } from "../../components/pages/PartnerPage";

export const metadata: Metadata = {
  title: "Partner with us",
  description: "ClimaSense turns climate data into early warnings and farm and health decisions in Hausa and English for Northern Nigeria. Fund a pilot, sponsor alerts or partner on data.",
};

export default function Page() {
  return <PartnerPage />;
}
