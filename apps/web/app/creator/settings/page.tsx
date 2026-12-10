import { BadgeCheckIcon, CameraIcon, FileTextIcon, PlayIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { AccountSection } from "@/components/portal/AccountSection";
import {
  ApplyVerificationForm,
  DisconnectButton,
  KycRemoveButton,
  KycUploadForm,
} from "@/components/portal/PortalForms";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { startSocialConnectAction } from "@/app/actions/portal";
import { apiGet } from "@/lib/apiServer";
import { formatNumber } from "@/lib/utils";

interface OwnProfile {
  tier: string;
  followerCount: number;
  verifiedBadge?: boolean;
  socialAccounts: Array<{ platform: string; handle: string; followerCount: number }>;
}

interface Verification {
  latest: { id: string; status: "pending" | "approved" | "rejected"; createdAt: string } | null;
  documents: Array<{ key: string; name: string; mime: string; bytes: number; uploadedAt: string; attached: boolean }>;
}

const PLATFORMS = [
  { id: "instagram", label: "Instagram", icon: CameraIcon, note: "Professional (creator or business) account" },
  { id: "youtube", label: "YouTube", icon: PlayIcon, note: "Your channel's subscriber count" },
] as const;

const CONNECT_MESSAGES: Record<string, string> = {
  unavailable: "That platform is not connected to Creefi yet. Please try again later.",
  cancelled: "Connection cancelled — nothing changed.",
  expired: "That connection link expired or did not match. Please start again.",
  provider: "The platform did not return your account details. Please try again.",
  failed: "Could not connect that account. Please try again.",
  invalid: "Unknown platform.",
};

const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default async function CreatorSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; connect?: string; tier?: string }>;
}) {
  const sp = await searchParams;
  const [profileRes, verification] = await Promise.all([
    apiGet<{ profile: OwnProfile }>("/profile").catch(() => null),
    apiGet<Verification>("/verification").catch(() => null),
  ]);
  const profile = profileRes?.profile ?? null;
  const connected = new Map((profile?.socialAccounts ?? []).map((a) => [a.platform.toLowerCase(), a]));
  const looseKeys = (verification?.documents ?? []).filter((d) => !d.attached).map((d) => d.key);
  const status = verification?.latest?.status;

  return (
    <PortalShell title="Settings" eyebrow="Creator portal" description="Connected accounts, the Pro Creator badge, and your account.">
      <div className="flex flex-col gap-6">
        {/* ------------------------------------------------ social accounts */}
        <Card id="social" className="fy-card scroll-mt-24 border-0">
          <CardHeader>
            <CardTitle className="font-heading">Connected accounts</CardTitle>
            <CardDescription>
              Your tier comes from your real follower count, read from the platform — you never type it in. Creefi
              asks for read-only access: no posting, no messages.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {sp.connected && (
              <Alert>
                <BadgeCheckIcon />
                <AlertDescription>
                  Connected {sp.connected}. {sp.tier ? `Your tier is ${sp.tier}.` : ""}
                </AlertDescription>
              </Alert>
            )}
            {sp.connect && (
              <Alert variant="destructive">
                <AlertDescription>{CONNECT_MESSAGES[sp.connect] ?? CONNECT_MESSAGES.failed}</AlertDescription>
              </Alert>
            )}
            {profile && (
              <p className="text-sm text-muted-foreground">
                Current tier <span className="font-semibold capitalize text-foreground">{profile.tier}</span> from{" "}
                <span className="font-number font-semibold text-foreground">{formatNumber(profile.followerCount)}</span>{" "}
                followers across connected accounts.
              </p>
            )}
            <ul className="flex flex-col gap-3">
              {PLATFORMS.map((p) => {
                const account = connected.get(p.id);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6]">
                        <p.icon className="size-5" aria-hidden />
                      </span>
                      <div className="flex flex-col">
                        <span className="font-semibold">{p.label}</span>
                        <span className="text-sm text-muted-foreground">
                          {account ? (
                            <>
                              {account.handle} · <span className="font-number">{formatNumber(account.followerCount)}</span> followers
                            </>
                          ) : (
                            p.note
                          )}
                        </span>
                      </div>
                    </div>
                    {account ? (
                      <DisconnectButton platform={p.id} />
                    ) : (
                      <form action={startSocialConnectAction}>
                        <input type="hidden" name="platform" value={p.id} />
                        <Button type="submit" size="sm">Connect {p.label}</Button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* --------------------------------------------------- verification */}
        <Card id="verification" className="fy-card scroll-mt-24 border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              Pro Creator badge
              {profile?.verifiedBadge && <StatusBadge tone="success">Verified</StatusBadge>}
              {!profile?.verifiedBadge && status === "pending" && <StatusBadge tone="warning">Under review</StatusBadge>}
              {!profile?.verifiedBadge && status === "rejected" && <StatusBadge tone="danger">Not approved</StatusBadge>}
            </CardTitle>
            <CardDescription>
              Optional. A verified identity and an engagement check, shown as a badge brands can filter by. Documents
              are stored privately, opened only by Creefi&apos;s review team (every view is logged), and erased if you
              delete your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {profile?.verifiedBadge ? (
              <p className="text-sm text-muted-foreground">You are verified. Nothing else to do.</p>
            ) : status === "pending" ? (
              <p className="text-sm text-muted-foreground">
                Submitted on {new Date(verification!.latest!.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}.
                We review in the order received.
              </p>
            ) : (
              <>
                {status === "rejected" && (
                  <p className="text-sm text-muted-foreground">Your last application was not approved. You can apply again with clearer documents.</p>
                )}
                {(verification?.documents.length ?? 0) > 0 && (
                  <ul className="flex flex-col gap-2">
                    {verification!.documents.map((d) => (
                      <li key={d.key} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                        <span className="flex min-w-0 items-center gap-2 text-sm">
                          <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="truncate">{d.name}</span>
                          <span className="font-number text-xs text-muted-foreground">{kb(d.bytes)}</span>
                          {d.attached && <span className="text-xs text-muted-foreground">· submitted</span>}
                        </span>
                        {!d.attached && <KycRemoveButton docKey={d.key} name={d.name} />}
                      </li>
                    ))}
                  </ul>
                )}
                <KycUploadForm />
                <ApplyVerificationForm keys={looseKeys} />
              </>
            )}
          </CardContent>
        </Card>

        <AccountSection role="creator" />
      </div>
    </PortalShell>
  );
}
