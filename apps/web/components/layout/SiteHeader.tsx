import { getRole, isSignedIn } from "@/lib/session";
import { Navbar } from "./Navbar";

/**
 * Server wrapper that reads the session cookie and hands the header what it
 * needs. Navbar itself stays a client component for the mobile sheet, and never
 * touches the token.
 */
export function SiteHeader() {
  return <Navbar signedIn={isSignedIn()} role={getRole()} />;
}
