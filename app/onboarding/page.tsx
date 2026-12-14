import { redirect } from "next/navigation";
import { currentSession } from "@/lib/current-session";
import { OnboardingForm } from "./form";

export const metadata = { title: "New Client Onboarding" };

export default async function OnboardingPage() {
  const session = await currentSession();
  if (!session || session.role !== "wgi") redirect("/");
  return <OnboardingForm />;
}
