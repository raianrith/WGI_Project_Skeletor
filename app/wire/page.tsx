import { HeartPulse } from "lucide-react";
import { Card } from "../components/ui/card";
import { EmptyState } from "../components/ui/empty-state";

export default function Page() {
  return (
    <Card>
      <EmptyState
        icon={<HeartPulse size={20} />}
        title="All Clients Health Is Coming Soon"
        explanation="Every client will be on one page here, with the ones that need attention first."
      />
    </Card>
  );
}
