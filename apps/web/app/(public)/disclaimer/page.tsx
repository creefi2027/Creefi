import Link from "next/link";
import type { Metadata } from "next";
import { Bullets, Clause, LegalPage } from "@/components/layout/LegalPage";
import { COMPANY, CONTACT } from "@/lib/companyInfo";

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "What Creefi does and does not guarantee about creators, brands, metrics, earnings and outcomes.",
};

export default function DisclaimerPage() {
  return (
    <LegalPage
      title="Disclaimer"
      intro={`What ${COMPANY.productName} does and does not stand behind. Read alongside the terms and conditions.`}
    >
      <Clause number="1" title="We introduce, we do not deliver">
        <p>
          {COMPANY.legalName} operates an introduction platform. We are not an advertising agency,
          a talent manager, an employer, or a party to any agreement reached between a brand and a
          creator through {COMPANY.productName}.
        </p>
        <p>
          Once contact is shared, the collaboration is entirely between the two of you: its scope,
          its price, its deadlines and its quality. We have no visibility into it and no control
          over it.
        </p>
      </Clause>

      <Clause number="2" title="Third-party metrics">
        <p>
          Follower counts and engagement figures come from Instagram and YouTube via accounts the
          creator connects. We pass on what those platforms report at the time of the sync.
        </p>
        <Bullets
          items={[
            "We do not independently audit those numbers, except where a creator applies for the Pro Creator badge.",
            "Figures can be out of date between scheduled refreshes.",
            "A third-party platform can change how it counts or reports, without notice to us.",
            "Follower tier is derived from these figures, so the same caveats apply to it.",
          ]}
        />
      </Clause>

      <Clause number="3" title="No guarantee of results">
        <p>Nothing on this site is a promise about outcomes. In particular:</p>
        <Bullets
          items={[
            "Buying credits does not guarantee that any creator will reply, accept, or share contact details.",
            "Listing as a creator does not guarantee any proposals, any income, or any visibility in search.",
            "Search ranking weighting favours smaller creators, but it is a ranking signal — not a commitment about how often anyone appears.",
            "Any figures used to illustrate the product are examples, not projections of what you will earn or achieve.",
          ]}
        />
      </Clause>

      <Clause number="4" title="Verification is a signal, not a warranty">
        <p>
          The Pro Creator badge reflects a KYC check and an engagement-authenticity audit at a point
          in time. It is a trust signal to help you decide, not a warranty of a creator&apos;s
          conduct, reliability or performance on a future campaign.
        </p>
        <p>
          Equally, the absence of a badge does not imply anything negative — verification is
          optional and paid.
        </p>
      </Clause>

      <Clause number="5" title="Off-platform activity">
        <p>
          When a creator releases contact details, conversation typically moves off Creefi. We
          cannot see, record, moderate or evidence anything that happens there.
        </p>
        <p>
          If a dispute arises about off-platform dealings, the material we can offer is limited to
          what exists on the platform: the proposal, its status, and any in-platform chat. Keep your
          own records.
        </p>
      </Clause>

      <Clause number="6" title="Not professional advice">
        <p>
          Nothing on {COMPANY.productName} — including anything about GST, TDS, invoicing or
          contracts — is legal, tax, financial or accounting advice. Invoices are generated to help
          with your record-keeping; they do not replace advice from a qualified professional about
          your own obligations.
        </p>
      </Clause>

      <Clause number="7" title="External links">
        <p>
          Creator profiles contain portfolio links to third-party sites and media. We do not control
          that content, do not endorse it, and are not responsible for it. Follow external links at
          your own discretion.
        </p>
      </Clause>

      <Clause number="8" title="Availability">
        <p>
          We work to keep {COMPANY.productName} available and correct, but we do not guarantee
          uninterrupted access. Maintenance, third-party outages and faults happen. Where a fault of
          ours costs you credits, tell us at{" "}
          <a href={`mailto:${CONTACT.support}`} className="font-medium text-primary hover:underline">
            {CONTACT.support}
          </a>{" "}
          and we will put it right.
        </p>
        <p>
          The liability limits in our{" "}
          <Link href="/terms" className="font-medium text-primary hover:underline">
            terms and conditions
          </Link>{" "}
          apply to everything on this page.
        </p>
      </Clause>
    </LegalPage>
  );
}
