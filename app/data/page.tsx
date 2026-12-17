import { currentSession } from "@/lib/current-session";
import { accessByClient } from "@/lib/data-access";
import { clientIds } from "@/lib/sample";
import { DataPortal } from "../components/data-portal";

export const metadata = { title: "Client Data Portal" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await currentSession();
  const access = await accessByClient(clientIds);
  return <DataPortal access={access} viewer={session?.email ?? null} now={new Date().toISOString()} />;
}
