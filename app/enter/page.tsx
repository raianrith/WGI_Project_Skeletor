import { currentSession } from "@/lib/current-session";
import { PortalChooser } from "./chooser";

export const metadata = { title: "Choose a view" };

export default async function EnterPage() {
  const session = await currentSession();
  return <PortalChooser session={session} />;
}
