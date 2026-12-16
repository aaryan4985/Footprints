import { CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import type { IdentityConfidence } from "@/types/evidence";
import { Badge } from "@/components/ui/badge";

export function ConfidenceBadge({
  confidence,
}: {
  confidence: IdentityConfidence;
}) {
  if (confidence === "CONFIRMED") {
    return (
      <Badge variant="confirmed">
        <CheckCircle2 className="h-3 w-3" />
        CONFIRMED
      </Badge>
    );
  }
  if (confidence === "LIKELY") {
    return (
      <Badge variant="likely">
        <HelpCircle className="h-3 w-3" />
        LIKELY
      </Badge>
    );
  }
  return (
    <Badge variant="unverified">
      <ShieldAlert className="h-3 w-3" />
      UNVERIFIED
    </Badge>
  );
}
