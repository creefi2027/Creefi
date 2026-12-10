import bcrypt from 'bcryptjs';
import request from 'supertest';
import { signToken } from '../src/middleware/auth';
import { BrandProfile } from '../src/models/BrandProfile';
import { CreatorProfile } from '../src/models/CreatorProfile';
import { CreditWallet } from '../src/models/CreditWallet';
import { User } from '../src/models/User';

export interface TestActor {
  userId: string;
  profileId: string;
  token: string;
  auth: string;
}

export async function makeBrand(
  email = `brand-${Date.now()}-${Math.random().toString(36).slice(2)}@test.dev`,
  opts: { openToCreatorOutreach?: boolean } = {},
): Promise<TestActor> {
  const user = await User.create({
    role: 'brand',
    email,
    passwordHash: await bcrypt.hash('correct-horse-battery', 4),
  });
  const profile = await BrandProfile.create({
    userId: user._id,
    companyName: 'Test Brand',
    city: 'Kolkata',
    industryCategory: 'D2C',
    // Most suites exercise the thread gate, which needs an opted-in brand
    // (D03). The opt-out path has its own tests.
    openToCreatorOutreach: opts.openToCreatorOutreach ?? true,
  });
  await CreditWallet.create({ brandId: profile._id, balance: 0 });
  const token = signToken({ sub: user.id, role: 'brand', email });
  return { userId: user.id, profileId: profile.id, token, auth: `Bearer ${token}` };
}

export async function makeCreator(
  overrides: Partial<{ tier: string; email: string; phone: string; contactEmail: string }> = {},
): Promise<TestActor> {
  const email = overrides.email ?? `creator-${Date.now()}-${Math.random()}@test.dev`;
  const user = await User.create({
    role: 'creator',
    email,
    passwordHash: await bcrypt.hash('correct-horse-battery', 4),
  });
  const profile = await CreatorProfile.create({
    userId: user._id,
    displayName: 'Test Creator',
    tier: overrides.tier ?? 'nano',
    followerCount: 5_000,
    categories: ['food-restaurants'],
    socialAccounts: [
      // Platform is stored as the enum slug, never a display label — the label
      // is applied at serialisation time (SOCIAL_PLATFORM_LABELS).
      { platform: 'instagram', handle: '@secret.handle', followerCount: 5_000, connectedAt: new Date() },
    ],
    phone: overrides.phone ?? '+91 98301 00000',
    email: overrides.contactEmail ?? 'private@creator.test',
  });
  const token = signToken({ sub: user.id, role: 'creator', email });
  return { userId: user.id, profileId: profile.id, token, auth: `Bearer ${token}` };
}

export async function makeAdmin(email = `admin-${Date.now()}-${Math.random().toString(36).slice(2)}@test.dev`): Promise<TestActor> {
  const user = await User.create({
    role: 'admin',
    email,
    passwordHash: await bcrypt.hash('correct-horse-battery', 4),
  });
  const token = signToken({ sub: user.id, role: 'admin', email });
  return { userId: user.id, profileId: '', token, auth: `Bearer ${token}` };
}

export const call = (app: Parameters<typeof request>[0], method: 'get' | 'post' | 'patch' | 'delete', path: string) =>
  request(app)[method](path);
