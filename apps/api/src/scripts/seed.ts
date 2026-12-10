/**
 * Local development seed — CLAUDE.md Rule 10.
 *
 * This file is the ONLY place mock data may exist. It is never imported by
 * production code; it is run by hand via `npm run seed`. It refuses to run
 * against a production environment.
 */
import 'dotenv/config';

import bcrypt from 'bcryptjs';
import { DEFAULT_BOOST_WEIGHTS, DEFAULT_TIER_WEIGHTS } from '@creefi/shared-types';
import { env } from '../config/env';
import { connectDb, disconnectDb } from '../db';
import { BoostConfig } from '../models/BoostConfig';
import { BrandProfile } from '../models/BrandProfile';
import { ConsentRecord } from '../models/ConsentRecord';
import { CreatorProfile } from '../models/CreatorProfile';
import { CreditWallet } from '../models/CreditWallet';
import { User } from '../models/User';
import { syncCreatorTier } from '../services/tierCalculator';
import { CONSENT_POLICY_VERSION } from '../routes/auth.routes';

const SEED_CREATORS = [
  {
    displayName: 'Aanya Sharma',
    bio: 'Kolkata street food reviewer and home recipe developer.',
    categories: ['food-restaurants'],
    city: 'Kolkata',
    barterOpen: true,
    engagementRate: 8.4,
    accounts: [{ platform: 'instagram', handle: '@aanya.bites', followerCount: 6_850 }],
  },
  {
    displayName: 'Rohan Verma',
    bio: 'Affordable gadget reviews and productivity software for students.',
    categories: ['tech-gadgets', 'education'],
    city: 'Siliguri',
    barterOpen: true,
    engagementRate: 5.6,
    accounts: [
      { platform: 'instagram', handle: '@rohan.tech', followerCount: 22_500 },
      { platform: 'youtube', handle: 'RohanTechHacks', followerCount: 20_000 },
    ],
  },
  {
    displayName: 'Priya Mukherjee',
    bio: 'Ethical fashion stylist and saree draping artist.',
    categories: ['fashion-beauty'],
    city: 'Kolkata',
    barterOpen: false,
    engagementRate: 4.2,
    accounts: [{ platform: 'instagram', handle: '@priya.styled', followerCount: 185_000 }],
  },
  {
    displayName: 'Kabir Sen',
    bio: 'Calisthenics trainer and sports nutritionist.',
    categories: ['fitness-health'],
    city: 'Mumbai',
    barterOpen: false,
    engagementRate: 3.9,
    accounts: [{ platform: 'instagram', handle: '@kabir.fitness', followerCount: 640_000 }],
  },
];

async function main(): Promise<void> {
  const config = env();
  if (config.NODE_ENV === 'production') {
    throw new Error('seed.ts must never run against production');
  }

  await connectDb();

  await BoostConfig.findOneAndUpdate(
    { key: 'singleton' },
    {
      $setOnInsert: {
        key: 'singleton',
        tierWeights: DEFAULT_TIER_WEIGHTS,
        ...DEFAULT_BOOST_WEIGHTS,
      },
    },
    { upsert: true, new: true },
  );

  const passwordHash = await bcrypt.hash('creefi-dev-password', 10);

  if (config.ADMIN_SEED_EMAIL) {
    const admin = await User.findOneAndUpdate(
      { email: config.ADMIN_SEED_EMAIL },
      { $setOnInsert: { role: 'admin', email: config.ADMIN_SEED_EMAIL, passwordHash } },
      { upsert: true, new: true },
    );
    console.log(`admin: ${admin.email}`);
  }

  const brandUser = await User.findOneAndUpdate(
    { email: 'brand@creefi.local' },
    { $setOnInsert: { role: 'brand', email: 'brand@creefi.local', passwordHash } },
    { upsert: true, new: true },
  );
  const brand = await BrandProfile.findOneAndUpdate(
    { userId: brandUser._id },
    {
      $setOnInsert: {
        userId: brandUser._id,
        companyName: 'Bhukkad Cafe',
        city: 'Kolkata',
        industryCategory: 'Food & beverage',
        // Dev brand welcomes creator outreach so the creator-side brand list
        // (D03 mutual opt-in) has something to show locally.
        openToCreatorOutreach: true,
      },
    },
    { upsert: true, new: true },
  );
  await CreditWallet.findOneAndUpdate(
    { brandId: brand._id },
    {
      $setOnInsert: {
        brandId: brand._id,
        balance: 25,
        reserved: 0,
        // Every credit needs a ledger source, or reconciliation flags the wallet.
        transactions: [{ type: 'grant', amount: 25, createdAt: new Date() }],
      },
    },
    { upsert: true },
  );
  await ConsentRecord.findOneAndUpdate(
    { userId: brandUser._id, purpose: 'matchmaking' },
    {
      $setOnInsert: {
        userId: brandUser._id,
        purpose: 'matchmaking',
        granted: true,
        policyVersion: CONSENT_POLICY_VERSION,
      },
    },
    { upsert: true },
  );

  for (const [i, spec] of SEED_CREATORS.entries()) {
    const email = `creator${i + 1}@creefi.local`;
    const user = await User.findOneAndUpdate(
      { email },
      { $setOnInsert: { role: 'creator', email, passwordHash } },
      { upsert: true, new: true },
    );

    const profile = await CreatorProfile.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          displayName: spec.displayName,
          bio: spec.bio,
          categories: spec.categories,
          city: spec.city,
          barterOpen: spec.barterOpen,
          engagementRate: spec.engagementRate,
          verifiedBadge: true,
          socialAccounts: spec.accounts.map((a) => ({ ...a, connectedAt: new Date() })),
          phone: `+91 98${String(300_00000 + i).slice(0, 8)}`,
          email: `${spec.displayName.split(' ')[0]?.toLowerCase()}@creator.local`,
        },
      },
      { upsert: true, new: true },
    );

    await ConsentRecord.findOneAndUpdate(
      { userId: user._id, purpose: 'matchmaking' },
      {
        $setOnInsert: {
          userId: user._id,
          purpose: 'matchmaking',
          granted: true,
          policyVersion: CONSENT_POLICY_VERSION,
        },
      },
      { upsert: true },
    );

    // Tier is derived, never seeded directly (Rule 12).
    const result = await syncCreatorTier(profile.id);
    console.log(`creator: ${spec.displayName} — ${result.followerCount} followers, ${result.tier}`);
  }

  console.log('\nSeed complete. Dev password for every account: creefi-dev-password');
  await disconnectDb();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDb();
  process.exit(1);
});
