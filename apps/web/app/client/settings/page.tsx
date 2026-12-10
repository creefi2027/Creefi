import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { AccountSection } from "@/components/portal/AccountSection";
import { BrandSettingsForm } from "@/components/portal/PortalForms";
import { apiGet } from "@/lib/apiServer";
import { getFeatures } from "@/lib/features";

interface BrandProfile {
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber: string | null;
  openToCreatorOutreach: boolean;
  email: string;
}

export default async function BrandSettingsPage() {
  const [profile, flags] = await Promise.all([
    apiGet<BrandProfile>("/brand/profile").catch(() => null),
    getFeatures(),
  ]);

  return (
    <PortalShell title="Settings" eyebrow="Brand portal" description="Your company details, who can reach you, and your account.">
      <div className="flex flex-col gap-6">
        <Card className="fy-card border-0">
          <CardHeader>
            <CardTitle className="font-heading">Company</CardTitle>
            <CardDescription>
              Shown to creators on your proposals{flags.creatorOutreach ? " and, if you allow it, in the brand list creators browse" : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile ? (
              <BrandSettingsForm {...profile} />
            ) : (
              <p className="text-sm text-muted-foreground">Could not load your company details. Refresh in a moment.</p>
            )}
          </CardContent>
        </Card>
        <AccountSection role="brand" {...(profile?.email ? { email: profile.email } : {})} />
      </div>
    </PortalShell>
  );
}
