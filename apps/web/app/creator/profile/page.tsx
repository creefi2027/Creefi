import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PortalShell } from "@/components/layout/PortalShell";
import { CreatorProfileForm } from "@/components/creator/CreatorProfileForm";
import { ContactDetailsForm } from "@/components/creator/ContactDetailsForm";
import { ApiError, apiGet } from "@/lib/apiServer";
import type { Tier } from "@/lib/creatorsData";

/**
 * GET /api/profile is the one endpoint that returns a creator their own gated
 * fields. It is scoped to the token's profile id, so it can only ever return
 * the caller's own record.
 */
interface OwnProfile {
  displayName: string;
  bio: string;
  city?: string;
  categories: string[];
  tier: Tier;
  followerCount: number;
  barterOpen: boolean;
  autoShareContact: boolean;
  autoShareAllowed: boolean;
  socialAccounts: Array<{ platform: string; handle: string; followerCount: number }>;
  phone?: string;
  email?: string;
}

export default async function CreatorProfilePage() {
  let profile: OwnProfile | null = null;
  let error: string | null = null;

  try {
    const data = await apiGet<{ profile: OwnProfile }>("/profile");
    profile = data.profile;
  } catch (err) {
    error = err instanceof ApiError ? err.message : "Could not load your profile.";
  }

  return (
    <PortalShell title="Your profile" description="What brands see before they spend a credit.">
      {error || !profile ? (
        <Alert variant="destructive">
          <AlertTitle>Profile unavailable</AlertTitle>
          <AlertDescription>{error ?? "No profile found for this account."}</AlertDescription>
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
        <CreatorProfileForm
          displayName={profile.displayName}
          bio={profile.bio}
          city={profile.city ?? ""}
          categories={profile.categories}
          tier={profile.tier}
          followerCount={profile.followerCount}
          barterOpen={profile.barterOpen}
          autoShareContact={profile.autoShareContact}
          autoShareAllowed={profile.autoShareAllowed}
          socialAccounts={profile.socialAccounts}
        />
        <ContactDetailsForm phone={profile.phone ?? ""} email={profile.email ?? ""} />
        </div>
      )}
    </PortalShell>
  );
}
