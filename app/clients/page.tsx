import { redirect } from "next/navigation";
import { listClientRecords } from "@/lib/client-records";
import { currentSession } from "@/lib/current-session";
import type { ClientId } from "@/lib/sample";
import { ClientDirectory } from "./directory";

export const metadata = { title: "Client Information" };

const everyClient: ClientId[] = ["pq", "apex", "northline"];

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.ready) redirect("/");
  const query = await searchParams;
  const allowed = session.allClients || !session.clients?.length ? everyClient : everyClient.filter((id) => session.clients?.includes(id));
  const records = await listClientRecords(allowed);
  return <ClientDirectory records={records} startNew={query.add === "1"} />;
}
