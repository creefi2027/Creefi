import Link from "next/link";
import type { Metadata } from "next";
import { Bullets, Clause, LegalPage } from "@/components/layout/LegalPage";
import { COMPANY, CONTACT } from "@/lib/companyInfo";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description:
    "The agreement between you and GrindX Technologies Pvt. Ltd. for using the Creefi platform.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro={`These terms govern your use of ${COMPANY.productName}, operated by ${COMPANY.legalName}. By creating an account you agree to them.`}
    >
      <Clause number="1" title="What Creefi is">
        <p>
          {COMPANY.productName} is a marketplace that lets brands discover creators and send them
          proposals. It is an introduction platform, not an agency, employer, or party to any
          agreement you reach.
        </p>
        <p>
          We do not negotiate, guarantee, supervise or deliver any campaign. Any contract that
          follows an introduction is between the brand and the creator directly.
        </p>
      </Clause>

      <Clause number="2" title="Accounts">
        <Bullets
          items={[
            "You must be at least 18 and able to enter a binding contract under Indian law.",
            "The information you provide must be accurate, and you must keep it current.",
            "You are responsible for what happens under your account and for keeping your password safe.",
            "One person or business, one account. Creating accounts to evade a rate limit, a suspension or a payment is a breach of these terms.",
            "Admin accounts are issued by us. They cannot be self-registered.",
          ]}
        />
      </Clause>

      <Clause number="3" title="Credits and payment">
        <Bullets
          items={[
            "Brands buy credits. One credit sends one proposal to one creator.",
            "A credit is consumed at the moment you send, whether the creator accepts, declines, or never replies. You are paying for the ask, not the outcome.",
            "Prices are shown inclusive of GST at the applicable rate, and a GST invoice is issued automatically for every payment.",
            "Credits bought in a pack do not expire. Subscription credits are granted each cycle.",
            "Proposal sends are rate-limited per brand. A blocked send does not consume a credit.",
            "We may change prices. Changes apply to purchases made after the change, never retroactively to credits you already hold.",
          ]}
        />
        <p>
          <strong className="text-foreground">Refunds.</strong> Credits are consumed on send and are
          not refundable on that basis alone. If credits were charged in error, a payment was
          duplicated, or the platform failed to deliver a proposal you paid for, write to{" "}
          <a href={`mailto:${CONTACT.support}`} className="font-medium text-primary hover:underline">
            {CONTACT.support}
          </a>{" "}
          and we will investigate and refund where the fault is ours.
        </p>
      </Clause>

      <Clause number="4" title="No commission on your deals">
        <p>
          Creefi does not take a percentage of any deal value. Revenue is collected at the proposal
          step, at subscription billing, at optional verification, and as a flat convenience fee if
          both parties choose escrow. Nothing in these terms entitles us to a share of what you
          agree with a counterparty.
        </p>
      </Clause>

      <Clause number="5" title="Contact details and confidentiality">
        <p>
          Creator contact details are released only by the creator, for a specific conversation, and
          only for the fields they choose. If a creator releases their details to you:
        </p>
        <Bullets
          items={[
            "Use them only for the collaboration you proposed.",
            "Do not add them to a marketing list, resell them, share them with another brand, or publish them.",
            "Stop contacting them if they ask you to, or if they revoke access.",
          ]}
        />
        <p>
          Misusing released contact details is a serious breach. We may suspend or terminate the
          account, and the creator may have separate legal remedies against you.
        </p>
      </Clause>

      <Clause number="6" title="Acceptable use">
        <p>You agree not to:</p>
        <Bullets
          items={[
            "Harass, threaten, defame or discriminate against anyone on the platform.",
            "Misrepresent your identity, your brand, your audience or your engagement figures.",
            "Buy followers or engagement, or otherwise manipulate the metrics that drive tier and ranking.",
            "Scrape, crawl or bulk-extract profiles or any part of the directory.",
            "Attempt to obtain contact details by any route other than a creator releasing them.",
            "Probe, reverse-engineer, or interfere with the security of the platform.",
            "Use Creefi to promote anything unlawful under Indian law.",
          ]}
        />
      </Clause>

      <Clause number="7" title="Content you post">
        <p>
          You keep ownership of your profile text, portfolio links, briefs and messages. You grant
          us a non-exclusive, royalty-free licence to host and display that content for the purpose
          of operating the platform — for example, showing your profile in the directory.
        </p>
        <p>
          You confirm you have the rights to everything you post, and that it does not infringe
          anyone else&apos;s intellectual property.
        </p>
      </Clause>

      <Clause number="8" title="Tier, ranking and verification">
        <Bullets
          items={[
            "Follower tier is calculated from connected accounts. It cannot be set manually, and a recalculation may move you between tiers.",
            "Search ranking applies a weighting that favours smaller creators. It is not a guarantee of visibility, volume of proposals, or any commercial outcome.",
            "The Pro Creator badge follows a KYC and engagement audit. We may decline an application, and we may withdraw a badge if the audit turns out to have been based on inaccurate information.",
          ]}
        />
      </Clause>

      <Clause number="9" title="Optional escrow">
        <p>
          Escrow is opt-in for both parties and carries a flat convenience fee that does not scale
          with the deal. Where escrow is used, either party may raise a dispute, which freezes the
          funds while we review the proposal history and chat transcript.
        </p>
        <p>
          Our decision on releasing or returning escrowed funds is administrative and made in good
          faith on the evidence available on the platform. It is not a legal determination of the
          underlying contract, and it does not prevent either party from pursuing other remedies.
        </p>
      </Clause>

      <Clause number="10" title="Suspension and termination">
        <p>
          You may close your account at any time. We may suspend or terminate an account that
          breaches these terms, and we will tell you why unless doing so would prejudice an
          investigation.
        </p>
        <p>
          On termination, unused credits are forfeited where the termination follows your breach. If
          we terminate for our own convenience, we will refund the value of unused credits.
        </p>
      </Clause>

      <Clause number="11" title="Liability">
        <p>
          The platform is provided as-is. We do not warrant that any creator will reply, that any
          campaign will perform, or that any figure reported by a third-party social platform is
          accurate.
        </p>
        <p>
          To the extent permitted by law, our total liability to you arising from these terms is
          limited to the amount you paid us in the twelve months before the claim. We are not liable
          for indirect or consequential loss, including lost profits or lost business
          opportunities.
        </p>
        <p>Nothing here limits liability for fraud or for anything that cannot be limited by law.</p>
      </Clause>

      <Clause number="12" title="Changes, governing law and disputes">
        <p>
          We may update these terms. Material changes will be notified before they take effect, and
          continuing to use the platform afterwards means you accept them.
        </p>
        <p>
          These terms are governed by the laws of {COMPANY.country}, and the parties submit to the
          exclusive jurisdiction of {COMPANY.jurisdiction}.
        </p>
        <p>
          Before formal proceedings, please raise the matter with us at{" "}
          <a
            href={`mailto:${CONTACT.grievance}`}
            className="font-medium text-primary hover:underline"
          >
            {CONTACT.grievance}
          </a>
          . Most disputes are resolvable that way.
        </p>
        <p>
          See also our{" "}
          <Link href="/privacy" className="font-medium text-primary hover:underline">
            Privacy policy
          </Link>{" "}
          and{" "}
          <Link href="/disclaimer" className="font-medium text-primary hover:underline">
            Disclaimer
          </Link>
          .
        </p>
      </Clause>
    </LegalPage>
  );
}
