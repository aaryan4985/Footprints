import { Suspense } from "react";
import { ResearchSessionClient } from "@/components/research/ResearchSessionClient";

export default function ResearchSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0B0A] p-8 font-mono text-xs text-[#898D87]">
          Initializing volatile research workspace…
        </div>
      }
    >
      <ResearchSessionClient params={params} />
    </Suspense>
  );
}
