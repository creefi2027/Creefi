import { DownloadIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm, DeleteAccountForm } from "@/components/portal/PortalForms";

/** Password, data export and account deletion — the same for both portals (DPDP). */
export function AccountSection({ role, email }: { role: "brand" | "creator"; email?: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Password</CardTitle>
          <CardDescription>{email ? `Signed in as ${email}.` : "Change the password you sign in with."}</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Your data</CardTitle>
          <CardDescription>
            Download everything Creefi holds about your account as a JSON file — profile, requests, messages you
            sent, consents{role === "brand" ? ", credits and invoices" : ", contact shares and verification"}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* A plain link: the route handler streams the file with your session. */}
          <a
            href="/account/export"
            className="inline-flex h-10 w-fit items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-secondary"
          >
            <DownloadIcon className="size-4" aria-hidden />
            Download my data
          </a>
        </CardContent>
      </Card>

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading text-destructive">Delete account</CardTitle>
          <CardDescription>Permanent. Read what happens before you confirm.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountForm role={role} />
        </CardContent>
      </Card>
    </div>
  );
}
