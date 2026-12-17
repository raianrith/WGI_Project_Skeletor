import { Flag } from "lucide-react";
import { Card } from "../components/ui/card";
import { EmptyState } from "../components/ui/empty-state";

export default function Page() {
  return (
    <Card>
      <EmptyState
        icon={<Flag size={20} />}
        title="Campaigns Is Coming Soon"
        explanation="Each campaign will get its own view here, with spend, leads, and pipeline from every platform it runs on."
      />
    </Card>
  );
}
