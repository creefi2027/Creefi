import Link from "next/link";
import type { Metadata } from "next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoIcon } from "lucide-react";
import { Bullets, Clause, LegalPage } from "@/components/layout/LegalPage";
import { COMPANY, CONTACT, POLICY_VERSION } from "@/lib/companyInfo";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Creefi collects, uses and protects personal data, and your rights under India's Digital Personal Data Protection Act 2023.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={`How ${COMPANY.legalName} handles personal data on ${COMPANY.productName}, and the rights you have under India's Digital Personal Data Protection Act, 2023.`}
    >
      <Alert>
        <InfoIcon />
        <AlertTitle>The short version</AlertTitle>
        <AlertDescription>
          We collect what matching needs and nothing more. A creator&apos;s phone number, email and
          exact handle are never shown to a brand unless that creator has explicitly released them,
          and they can take that access back. Delete your account and those details are erased, not
          just hidden.
        </AlertDescription>
      </Alert>

      <Clause number="1" title="Who we are">
        <p>
          {COMPANY.legalName} (&ldquo;Creefi&rdquo;, &ldquo;we&rdquo;) operates the{" "}
          {COMPANY.productName} platform. For the purposes of the Digital Personal Data Protection
          Act, 2023 (&ldquo;DPDP Act&rdquo;), we are the Data Fiduciary for the personal data
          described below. Our registered office is in {COMPANY.state}, {COMPANY.country}.
        </p>
        <p>
          Questions about this policy go to our {CONTACT.dpoTitle} at{" "}
          <a href={`mailto:${CONTACT.privacy}`} className="font-medium text-primary hover:underline">
            {CONTACT.privacy}
          </a>
          .
        </p>
      </Clause>

      <Clause number="2" title="The data we collect">
        <p>
          <strong className="text-foreground">From everyone:</strong>
        </p>
        <Bullets
          items={[
            "Email address and a hashed password. We never store your password in a readable form.",
            "A record of the consent you gave at signup — what you agreed to, which version of this policy, and when.",
            "Basic technical information needed to keep the service running and secure, such as your IP address at the moment of signup.",
          ]}
        />
        <p className="pt-2">
          <strong className="text-foreground">From creators:</strong>
        </p>
        <Bullets
          items={[
            "Display name, bio, city, chosen categories and portfolio links — all of which appear on your public profile.",
            "Follower counts and engagement figures, read from the social accounts you connect via OAuth. We never scrape; you authorise the read and can revoke it.",
            "Your phone number, email address and exact social handle. These are a gated set — see clause 4.",
            "Payout details, only if you choose to use escrow.",
            "KYC documents, only if you apply for the Pro Creator badge.",
          ]}
        />
        <p className="pt-2">
          <strong className="text-foreground">From brands:</strong>
        </p>
        <Bullets
          items={[
            "Company name, city, industry and optionally a GST number.",
            "Payment records processed by our payment gateway. We do not store your card details — the gateway does.",
          ]}
        />
      </Clause>

      <Clause number="3" title="Why we collect it, and on what basis">
        <p>
          We process personal data on the basis of the consent you give at signup, which is
          purpose-limited to matchmaking between brands and creators. That consent record is stored
          against your account with the policy version{" "}
          <span className="font-number">{POLICY_VERSION}</span>.
        </p>
        <Bullets
          items={[
            "Running the marketplace: showing profiles, matching brands to creators, delivering proposals and messages.",
            "Calculating your follower tier from connected accounts, so it is derived rather than self-reported.",
            "Taking payment for credits and subscriptions, and issuing the GST invoices the law requires.",
            "Preventing fraud and abuse, including verification audits and proposal rate limits.",
            "Meeting legal and tax obligations.",
          ]}
        />
        <p>
          We practise data minimisation: if a field is not used by tier calculation, matching or
          payouts, we do not ask for it.
        </p>
      </Clause>

      <Clause number="4" title="Creator contact details are gated">
        <p>
          This is the part of the policy that matters most, so it is stated plainly. A creator&apos;s
          phone number, email address, exact social handle and payout details are held as a gated
          set. They are excluded from creator queries at the database level, not filtered out before
          a response is sent.
        </p>
        <Bullets
          items={[
            "A brand sees none of these fields in the public directory, on a masked profile, or in search — signed in or not.",
            "They become visible to one specific brand only when the creator explicitly releases them for that specific conversation.",
            "Release is itemised: a creator can share a phone number without sharing an email.",
            "Nano and micro creators may opt into automatic release when they accept a proposal. Larger accounts are always manual. Even auto-release never includes the exact handle.",
            "A creator can revoke a release at any time, after which the brand can no longer see those details.",
            "Creefi's own staff cannot read creator contact details through the operations console.",
          ]}
        />
      </Clause>

      <Clause number="5" title="Who we share data with">
        <p>
          We do not sell personal data, and we do not share it for anyone else&apos;s advertising.
          We share it only with processors who help us run the service:
        </p>
        <Bullets
          items={[
            "Our payment gateway, to take payment and issue refunds.",
            "Instagram and YouTube, when you connect an account — the connection is initiated by you and readable only with your authorisation.",
            "Our hosting and database providers, who store the data on our behalf.",
            "Law enforcement or regulators, where we are legally required to and after satisfying ourselves that the request is valid.",
          ]}
        />
      </Clause>

      <Clause number="6" title="How long we keep it">
        <p>
          We keep your account data for as long as your account is open. When you delete your
          account, the gated fields in clause 4 are purged rather than flagged inactive.
        </p>
        <p>
          Some records survive deletion because the law requires it: invoices, tax records and the
          credit ledger are retained for the statutory period. Where possible these are held in a
          form that does not identify you beyond what the tax rules require.
        </p>
      </Clause>

      <Clause number="7" title="Your rights under the DPDP Act">
        <Bullets
          items={[
            "Access — ask for a summary of the personal data we hold about you and how it is processed.",
            "Correction — have inaccurate or incomplete data corrected, and outdated data updated.",
            "Erasure — have your personal data deleted where we no longer need it for the purpose you consented to.",
            "Withdrawal of consent — withdraw consent as easily as you gave it. Withdrawing generally means closing your account, since matchmaking is the only purpose we process for.",
            "Grievance redressal — complain to our Grievance Officer, and escalate to the Data Protection Board of India if you are not satisfied.",
            "Nomination — nominate someone to exercise these rights on your behalf if you are unable to.",
          ]}
        />
        <p>
          Write to{" "}
          <a href={`mailto:${CONTACT.privacy}`} className="font-medium text-primary hover:underline">
            {CONTACT.privacy}
          </a>{" "}
          to exercise any of these. We respond within {CONTACT.responseTarget} and resolve grievances
          within {CONTACT.grievanceTarget}.
        </p>
      </Clause>

      <Clause number="8" title="Security and breach notification">
        <p>
          Passwords are hashed, session tokens are stored in cookies that JavaScript cannot read,
          payment callbacks are cryptographically verified, and access to gated fields is restricted
          at the query level rather than by convention.
        </p>
        <p>
          No system is perfect. If a personal data breach occurs, we will notify the Data Protection
          Board of India and every affected user, describing what happened, what data was involved
          and what you should do.
        </p>
      </Clause>

      <Clause number="9" title="Children">
        <p>
          {COMPANY.productName} is not intended for anyone under 18. We do not knowingly process the
          personal data of children. If you believe a child has created an account, tell us at{" "}
          <a href={`mailto:${CONTACT.privacy}`} className="font-medium text-primary hover:underline">
            {CONTACT.privacy}
          </a>{" "}
          and we will remove it.
        </p>
      </Clause>

      <Clause number="10" title="Changes to this policy">
        <p>
          When we change this policy we update the date at the top and the stored policy version. If
          a change materially affects how we use your data, we will ask for your consent again
          rather than assume it. Continuing to use {COMPANY.productName} after a minor change means
          you accept it.
        </p>
        <p>
          See also our <Link href="/terms" className="font-medium text-primary hover:underline">Terms and conditions</Link>{" "}
          and{" "}
          <Link href="/trust" className="font-medium text-primary hover:underline">
            Trust &amp; safety
          </Link>{" "}
          page.
        </p>
      </Clause>
    </LegalPage>
  );
}
