"use client";

import { useState } from "react";
import { CircleCheckIcon, MailIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTACT } from "@/lib/companyInfo";
import { cn } from "@/lib/utils";

const TOPICS = [
  { value: "support", label: "Help with my account", to: CONTACT.support },
  { value: "sales", label: "Questions about credits or plans", to: CONTACT.general },
  { value: "privacy", label: "My personal data", to: CONTACT.privacy },
  { value: "grievance", label: "Raise a grievance", to: CONTACT.grievance },
];

/** Shared input look for glass cards. */
const FIELD =
  "h-11 rounded-xl border-[#CFDFF7] bg-white/80 px-3.5 text-base text-[#0A1838] shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] placeholder:text-[#33476E]/60 focus-visible:border-[#005BD6] focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/60 md:text-base";
const LABEL = "text-sm font-semibold text-[#0A1838]";

/**
 * Composes a message into the visitor's own mail client.
 *
 * Deliberately not a stored form. Creefi has no endpoint for unauthenticated
 * submissions, and building one would mean collecting names and email addresses
 * from people who have not consented to anything — the opposite of what the
 * privacy policy promises. A mailto keeps the message in the sender's hands
 * until they choose to send it, and gives them a copy in their own sent folder.
 */
export function ContactForm() {
  const [topic, setTopic] = useState(TOPICS[0]!.value);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const selected = TOPICS.find((t) => t.value === topic) ?? TOPICS[0]!;

  const href = `mailto:${selected.to}?subject=${encodeURIComponent(
    subject || `${selected.label} — Creefi`,
  )}&body=${encodeURIComponent(`${message}\n\n— ${name}`.trim())}`;

  const ready = message.trim().length > 0;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        window.location.href = href;
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-[#0A1838]">What is this about?</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {TOPICS.map((option) => {
            const isSelected = topic === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTopic(option.value)}
                aria-pressed={isSelected}
                className={cn(
                  "glass relative flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl py-2.5 pl-3.5 pr-3 text-left text-sm outline-none transition-[border-color,box-shadow,background] duration-200 focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70",
                  isSelected
                    ? "border-[#005BD6] bg-white font-semibold text-[#012AA6] shadow-[inset_0_1px_0_#fff,0_10px_26px_-14px_rgba(0,91,214,0.6)]"
                    : "border-[#CFDFF7] text-[#33476E] hover:border-[#99C4FF]",
                )}
              >
                {/* Selection is shown by icon + border + weight, never colour alone. */}
                <span
                  aria-hidden
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full border",
                    isSelected ? "border-transparent text-[#005BD6]" : "border-[#99C4FF]",
                  )}
                >
                  {isSelected && <CircleCheckIcon className="size-5" />}
                </span>
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="contact-name" className={LABEL}>
            Your name
          </Label>
          <Input
            id="contact-name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="How should we address you?"
            className={FIELD}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="contact-subject" className={LABEL}>
            Subject
          </Label>
          <Input
            id="contact-subject"
            autoComplete="off"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder={selected.label}
            className={FIELD}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-message" className={LABEL}>
          Message
        </Label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={6}
          required
          aria-describedby="contact-message-note"
          placeholder="Tell us what is going on. If it concerns a specific proposal or creator, mention which."
          className="min-h-36 w-full resize-y rounded-xl border border-[#CFDFF7] bg-white/80 px-3.5 py-3 text-base text-[#0A1838] shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] outline-none transition-colors placeholder:text-[#33476E]/60 focus-visible:border-[#005BD6] focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/60"
        />
      </div>

      <p
        id="contact-message-note"
        className="rounded-xl border border-[#CCE1FE] bg-[#EAF3FF]/70 p-3.5 text-xs leading-relaxed text-[#33476E]"
      >
        This opens the message in your own email app addressed to{" "}
        <span className="break-words font-semibold text-[#0A1838]">{selected.to}</span>. Nothing
        is stored by Creefi until you send it, and you keep a copy in your sent folder.
      </p>

      <Button
        type="submit"
        size="lg"
        disabled={!ready}
        className="btn-liquid h-12 w-full rounded-xl border-0 text-base font-semibold focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70"
      >
        <MailIcon data-icon="inline-start" aria-hidden />
        Open in my email app
      </Button>
    </form>
  );
}
