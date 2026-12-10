import type { Metadata } from "next";
import {
  Building2Icon,
  LifeBuoyIcon,
  MailIcon,
  MessageSquareTextIcon,
  ScaleIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/brand/PageHero";
import { ContactForm } from "@/components/contact/ContactForm";
import { COMPANY, CONTACT } from "@/lib/companyInfo";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Reach GrindX Technologies Pvt. Ltd. about your Creefi account, credits, privacy, or to raise a grievance.",
};

const CHANNELS = [
  {
    icon: MailIcon,
    label: "General and sales",
    value: CONTACT.general,
    note: "Credits, plans, anything about how Creefi works.",
  },
  {
    icon: LifeBuoyIcon,
    label: "Account support",
    value: CONTACT.support,
    note: "Trouble signing in, a proposal that went wrong, reporting behaviour.",
  },
  {
    icon: ShieldCheckIcon,
    label: `Privacy — ${CONTACT.dpoTitle}`,
    value: CONTACT.privacy,
    note: "Access, correction or erasure of your personal data under the DPDP Act 2023.",
  },
  {
    icon: ScaleIcon,
    label: "Grievance officer",
    value: CONTACT.grievance,
    note: `Formal complaints. Acknowledged promptly and resolved within ${CONTACT.grievanceTarget}.`,
  },
];

const ICON_TILE =
  "bg-brand-gradient grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_20px_-10px_rgba(0,91,214,0.7)]";

export default function ContactPage() {
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="contact"
          eyebrow="Contact us"
          title="Talk to a person"
          description={
            <>
              We aim to reply within {CONTACT.responseTarget}. If your message concerns a specific
              proposal or creator, mentioning which one gets you a faster answer.
            </>
          }
        />

        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 lg:px-8">
          <section
            aria-labelledby="contact-form-title"
            className="glass liquid-rim min-w-0 rounded-3xl p-5 sm:p-8"
          >
            <header className="mb-6 flex items-start gap-3.5">
              <span className={ICON_TILE}>
                <MessageSquareTextIcon className="size-5" aria-hidden />
              </span>
              <div className="flex flex-col gap-1">
                <h2
                  id="contact-form-title"
                  className="font-heading text-xl font-bold text-[#0A1838] sm:text-2xl"
                >
                  Send us a message
                </h2>
                <p className="text-sm leading-relaxed text-[#33476E]">
                  Pick a topic and we will route it to the right inbox.
                </p>
              </div>
            </header>
            <ContactForm />
          </section>

          <aside aria-label="Contact details" className="flex min-w-0 flex-col gap-4">
            <h2
              id="direct-channels-title"
              className="font-heading text-lg font-bold text-[#0A1838]"
            >
              Direct channels
            </h2>

            <ul className="flex flex-col gap-3">
              {CHANNELS.map((channel) => (
                <li
                  key={channel.label}
                  className="glass glass-sheen flex items-start gap-3.5 rounded-2xl p-4"
                >
                  <span className={ICON_TILE}>
                    <channel.icon className="size-5" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold text-[#0A1838]">{channel.label}</span>
                    <a
                      href={`mailto:${channel.value}`}
                      className="inline-flex min-h-11 items-center break-all text-sm font-semibold text-[#004EB7] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005BD6]"
                    >
                      {channel.value}
                    </a>
                    <span className="text-xs leading-relaxed text-[#33476E]">{channel.note}</span>
                  </div>
                </li>
              ))}
            </ul>

            <section
              aria-labelledby="registered-office-title"
              className="glass flex items-start gap-3.5 rounded-2xl p-4"
            >
              <span className={ICON_TILE}>
                <Building2Icon className="size-5" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-col gap-1 text-sm text-[#33476E]">
                <h2
                  id="registered-office-title"
                  className="font-heading text-base font-semibold text-[#0A1838]"
                >
                  Registered office
                </h2>
                <span className="font-medium text-[#0A1838]">{COMPANY.legalName}</span>
                {COMPANY.addressLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
                <span className="mt-2 border-t border-[#CFDFF7]/80 pt-2 font-number text-xs">
                  {COMPANY.cin}
                </span>
                <span className="font-number text-xs">{COMPANY.gstin}</span>
              </div>
            </section>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
