"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, CheckCircle2Icon, InfoIcon, LockIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { TierBadge } from "@/components/creefi/TierBadge";
import { saveCreatorProfileAction, type ProfileState } from "@/app/actions/profile";
import { CATEGORY_LABELS, MAX_CATEGORIES, TIER_RANGES, type Tier } from "@/lib/creatorsData";
import { cn, formatNumber } from "@/lib/utils";

const initial: ProfileState = {};

export interface CreatorProfileFormProps {
  displayName: string;
  bio: string;
  city: string;
  categories: string[];
  tier: Tier;
  followerCount: number;
  barterOpen: boolean;
  autoShareContact: boolean;
  /** Comes from the API, which derives it from the tier — not recomputed here. */
  autoShareAllowed: boolean;
  socialAccounts: Array<{ platform: string; handle: string; followerCount: number }>;
}

export function CreatorProfileForm(props: CreatorProfileFormProps) {
  const [state, formAction] = useActionState(saveCreatorProfileAction, initial);
  const [categories, setCategories] = useState<string[]>(props.categories);
  const [autoShare, setAutoShare] = useState(props.autoShareContact);

  const atLimit = categories.length >= MAX_CATEGORIES;

  const toggleCategory = (slug: string) =>
    setCategories((current) =>
      current.includes(slug)
        ? current.filter((c) => c !== slug)
        : current.length < MAX_CATEGORIES
          ? [...current, slug]
          : current,
    );

  return (
    <form action={formAction} className="flex max-w-3xl flex-col gap-6">
      {categories.map((slug) => (
        <input key={slug} type="hidden" name="categories" value={slug} />
      ))}

      {state.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.ok && (
        <Alert>
          <CheckCircle2Icon />
          <AlertDescription>Profile saved.</AlertDescription>
        </Alert>
      )}

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Basics</CardTitle>
          <CardDescription>Shown on your public, masked profile.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="displayName">Display name</Label>
            <Input id="displayName" name="displayName" defaultValue={props.displayName} required />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="bio">Bio</Label>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              maxLength={600}
              defaultValue={props.bio}
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <p className="text-xs text-muted-foreground">Up to 600 characters.</p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="city">City</Label>
            <Input id="city" name="city" defaultValue={props.city} />
          </div>
        </CardContent>
      </Card>

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Categories</CardTitle>
          <CardDescription>
            Pick up to {MAX_CATEGORIES}. Categories are a filter brands search on, not a ranking.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABELS).map(([slug, label]) => {
              const selected = categories.includes(slug);
              const disabled = !selected && atLimit;
              return (
                <Button
                  key={slug}
                  type="button"
                  size="lg"
                  variant={selected ? "default" : "outline"}
                  disabled={disabled}
                  onClick={() => toggleCategory(slug)}
                  className={cn(disabled && "opacity-40")}
                >
                  {label}
                </Button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="font-number font-semibold">{categories.length}</span> of{" "}
            <span className="font-number font-semibold">{MAX_CATEGORIES}</span> selected
            {atLimit && " — deselect one to change your mix."}
          </p>
        </CardContent>
      </Card>

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Tier &amp; connected accounts</CardTitle>
          <CardDescription>
            Calculated from your connected accounts. Not editable, by design.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <TierBadge tier={props.tier} showRange />
            <span className="font-number text-sm text-muted-foreground">
              {formatNumber(props.followerCount)} followers · {TIER_RANGES[props.tier]}
            </span>
          </div>

          {props.socialAccounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No accounts connected yet. Connecting one is what sets your tier.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {props.socialAccounts.map((account) => (
                <li
                  key={account.platform}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5"
                >
                  <span className="text-sm capitalize text-foreground">{account.platform}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">{account.handle}</span>
                    <span className="font-number text-sm font-semibold text-foreground">
                      {formatNumber(account.followerCount)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="fy-card border-0">
        <CardHeader>
          <CardTitle className="font-heading">Collaboration &amp; contact</CardTitle>
          <CardDescription>These two settings decide who can reach you and how.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="barterOpen" className="text-sm font-medium">
                Open to barter
              </Label>
              <p className="text-sm text-muted-foreground">
                Lets brands filter for creators who accept product or service instead of cash.
              </p>
            </div>
            <Switch id="barterOpen" name="barterOpen" defaultChecked={props.barterOpen} />
          </div>

          <Separator />

          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="autoShareContact" className="text-sm font-medium">
                Auto-share contact when I accept
              </Label>
              <p className="text-sm text-muted-foreground">
                Releases your contact details the moment you accept a proposal — fewer steps, but no
                second look.
              </p>
            </div>
            <Switch
              id="autoShareContact"
              name="autoShareContact"
              checked={autoShare && props.autoShareAllowed}
              disabled={!props.autoShareAllowed}
              onCheckedChange={setAutoShare}
            />
          </div>

          {!props.autoShareAllowed && (
            <Alert>
              <LockIcon />
              <AlertTitle>Auto-share is off for your tier</AlertTitle>
              <AlertDescription>
                Mid, macro and mega creators share contact manually, one proposal at a time. It is
                the setting that protects larger accounts from inbound volume, and the API enforces
                it regardless of what this page shows.
              </AlertDescription>
            </Alert>
          )}

          <Alert>
            <InfoIcon />
            <AlertTitle>Accepting is not sharing</AlertTitle>
            <AlertDescription>
              With auto-share off, accepting a proposal only opens a chat. Your phone and email stay
              private until you release them.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <SaveButton />
      </div>
    </form>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? "Saving…" : "Save changes"}
    </Button>
  );
}
