"use client";

import { useState } from "react";
import { SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProposalModal } from "@/components/proposals/ProposalModal";
import type { Tier } from "@/lib/creatorsData";

/** Client island on an otherwise server-rendered profile. */
export function SendProposalButton({
  creatorId,
  creatorName,
  creatorTier,
  protectedCredits = false,
  responseWindowHours = 72,
}: {
  creatorId: string;
  creatorName: string;
  creatorTier: Tier;
  protectedCredits?: boolean;
  responseWindowHours?: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size="lg" className="shrink-0" onClick={() => setOpen(true)}>
        <SendIcon data-icon="inline-start" />
        {protectedCredits ? "Request collaboration" : "Send proposal · 1 credit"}
      </Button>

      <ProposalModal
        open={open}
        onOpenChange={setOpen}
        creatorId={creatorId}
        creatorName={creatorName}
        creatorTier={creatorTier}
        protectedCredits={protectedCredits}
        responseWindowHours={responseWindowHours}
      />
    </>
  );
}
