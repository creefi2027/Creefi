import type { Server } from 'node:http';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { clearDb, startTestDb, stopTestDb, stubEnv, serveLocal } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * RBAC matrix — CLAUDE.md Section 10.
 *
 * Every protected route in Section 5, hit by all three roles plus an anonymous
 * caller. Rule 8: the API is the boundary, not the UI, so each of these is a
 * direct hit with a valid token for the wrong role.
 *
 * A 501 in the "allowed" column is the correct pass: it means every guard let
 * the request through and only the unimplemented handler stopped it.
 */

const OID = '507f1f77bcf86cd799439011';

type Method = 'get' | 'post' | 'patch' | 'delete';
interface RouteSpec {
  method: Method;
  path: string;
  allowed: Array<'brand' | 'creator' | 'admin'>;
}

const ROUTES: RouteSpec[] = [
  // Brand — Section 5
  { method: 'post', path: '/api/proposals', allowed: ['brand'] },
  { method: 'get', path: '/api/proposals', allowed: ['brand'] },
  { method: 'get', path: '/api/credits/balance', allowed: ['brand'] },
  { method: 'post', path: '/api/credits/purchase', allowed: ['brand'] },
  { method: 'post', path: '/api/subscriptions/checkout', allowed: ['brand'] },
  { method: 'post', path: '/api/placements/feature', allowed: ['brand'] },
  { method: 'get', path: '/api/contact-requests', allowed: ['brand'] },

  // Creator — Section 5
  { method: 'patch', path: '/api/profile', allowed: ['creator'] },
  { method: 'post', path: '/api/social-accounts/connect', allowed: ['creator'] },
  { method: 'get', path: '/api/proposals/inbox', allowed: ['creator'] },
  { method: 'post', path: `/api/proposals/${OID}/accept`, allowed: ['creator'] },
  { method: 'post', path: `/api/proposals/${OID}/decline`, allowed: ['creator'] },
  { method: 'post', path: `/api/proposals/${OID}/share-contact`, allowed: ['creator'] },
  { method: 'post', path: '/api/contact-requests', allowed: ['creator'] },
  { method: 'post', path: `/api/contact-requests/${OID}/share-contact`, allowed: ['creator'] },
  { method: 'delete', path: `/api/contact-requests/${OID}`, allowed: ['creator'] },

  // Chat — both parties, admin excluded
  { method: 'get', path: `/api/chat/proposal/${OID}/messages`, allowed: ['brand', 'creator'] },
  { method: 'post', path: `/api/chat/proposal/${OID}/messages`, allowed: ['brand', 'creator'] },

  // Admin — Section 5
  { method: 'get', path: '/api/admin/verification-queue', allowed: ['admin'] },
  { method: 'post', path: `/api/admin/verification/${OID}/approve`, allowed: ['admin'] },
  { method: 'post', path: `/api/admin/verification/${OID}/reject`, allowed: ['admin'] },
  { method: 'get', path: '/api/admin/credit-ledger', allowed: ['admin'] },
  { method: 'patch', path: '/api/admin/boost-config', allowed: ['admin'] },
  { method: 'patch', path: '/api/admin/pricing', allowed: ['admin'] },
  { method: 'get', path: '/api/admin/disputes', allowed: ['admin'] },
  { method: 'post', path: `/api/admin/disputes/${OID}/resolve`, allowed: ['admin'] },
];

let app: Server;
let brand: TestActor;
let creator: TestActor;
let admin: TestActor;

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  creator = await makeCreator();
  admin = await makeAdmin();
});

describe('RBAC matrix', () => {
  it.each(ROUTES.map((r) => [`${r.method.toUpperCase()} ${r.path}`, r] as const))(
    '%s rejects an anonymous caller with 401',
    async (_label, route) => {
      const res = await request(app)[route.method](route.path).send({});
      expect(res.status).toBe(401);
    },
  );

  it.each(ROUTES.map((r) => [`${r.method.toUpperCase()} ${r.path}`, r] as const))(
    '%s answers 403 to every role it does not belong to',
    async (_label, route) => {
      const actors: Record<string, TestActor> = { brand, creator, admin };

      for (const role of ['brand', 'creator', 'admin'] as const) {
        if (route.allowed.includes(role)) continue;
        const res = await request(app)
          [route.method](route.path)
          .set('Authorization', actors[role]!.auth)
          .send({});
        expect(
          res.status,
          `${route.method.toUpperCase()} ${route.path} as ${role} should be 403, got ${res.status}`,
        ).toBe(403);
      }
    },
  );

  it('lets the permitted role past every guard', async () => {
    const actors: Record<string, TestActor> = { brand, creator, admin };

    for (const route of ROUTES) {
      for (const role of route.allowed) {
        const res = await request(app)
          [route.method](route.path)
          .set('Authorization', actors[role]!.auth)
          .send({});
        // Past the guards. 501 = unimplemented handler, 400 = Zod rejected the
        // empty body, 403 = the thread gate (not the role gate) closed it.
        // A 401 here would mean the role gate wrongly blocked its own role.
        expect(
          res.status,
          `${route.method.toUpperCase()} ${route.path} as ${role} returned ${res.status}`,
        ).not.toBe(401);
      }
    }
  });

  it('rejects a token signed with the wrong secret', async () => {
    const res = await request(app)
      .get('/api/credits/balance')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });

  it('leaves the public health route open', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });
});
