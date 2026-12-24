import { describe, expect, test } from 'bun:test';

// Execute the real handlers with local doubles: no network, accounts or AI calls.
async function loadHandler(name: string, client: any, Stripe?: any) {
  const source = await Bun.file(new URL(`../${name}/index.ts`, import.meta.url)).text();
  const code = new Bun.Transpiler({ loader: 'ts' }).transformSync(
    source.replace(/^import .*;\r?\n/gm, ''),
  );
  let handler: (req: Request) => Promise<Response>;
  const serve = (callback: typeof handler) => { handler = callback; };
  const runtime = { serve, env: { get: () => 'local-test-value' } };
  new Function('serve', 'Deno', 'createClient', 'Stripe', 'console', 'fetch', code)(
    serve, runtime, () => client, Stripe,
    { log() {}, error() {} },
    () => { throw new Error('Unexpected network call'); },
  );
  return handler!;
}

const request = () => new Request('https://example.test', {
  method: 'POST',
  headers: { Authorization: 'Bearer local-test-token', Origin: 'https://nutrisuit.org' },
});

describe('Access checks before analyses and report generation', () => {
  for (const name of [
    'analyze-body-report', 'analyze-nutrition-label', 'analyze-evolution',
    'analyze-photos', 'generate-monthly-report',
  ]) {
    test(`${name}: deny missing access and RPC errors; allow authorized requests to continue`, async () => {
      for (const result of [
        { data: [{ has_access: false }], error: null },
        { data: null, error: null },
        { data: [], error: null },
        { data: [{ has_access: true }], error: { message: 'RPC failed' } },
        { data: [{ has_access: true }], error: null },
      ]) {
        const calls: unknown[] = [];
        const client = {
          auth: {
            getClaims: async () => ({ data: { claims: { sub: 'test-user' } }, error: null }),
            getUser: async () => ({ data: { user: { id: 'test-user' } }, error: null }),
          },
          rpc: async (...args: unknown[]) => { calls.push(args); return result; },
        };
        const handler = await loadHandler(name, client);
        const req = request();
        let bodyRead = false;
        req.json = async () => { bodyRead = true; throw new Error('Test stops after access check'); };
        const response = await handler(req);
        const allowed = !result.error && result.data?.[0]?.has_access === true;
        expect(calls).toEqual([['check_user_access', { _user_id: 'test-user' }]]);
        expect(bodyRead).toBe(allowed);
        expect(response.status).toBe(allowed ? 500 : 403);
        if (!allowed) {
          const body = await response.json();
          expect(body.error).toBe('Acesso não liberado para esta conta');
          if (name === 'analyze-body-report' || name === 'analyze-nutrition-label') {
            expect(body.success).toBe(false);
          }
          expect(response.headers.get('Content-Type')).toBe('application/json');
          expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://nutrisuit.org');
        }
      }
    });
  }
});

test('Role changes remove other roles first and do not hide write failures', async () => {
  for (const scenario of ['promote', 'demote', 'delete-error', 'upsert-error']) {
    let roles = [scenario === 'promote' ? 'user' : 'admin'];
    const target = scenario === 'promote' ? 'admin' : 'user';
    const calls: string[] = [];
    const client = {
      auth: { getClaims: async () => ({ data: { claims: { sub: 'acting-admin' } }, error: null }) },
      rpc: async () => ({ data: true, error: null }),
      from: (table: string) => {
        expect(table).toBe('user_roles');
        return {
          delete: () => ({ eq: (column: string, id: string) => {
            expect([column, id]).toEqual(['user_id', 'target-user']);
            return { neq: async (column: string, role: string) => {
              expect([column, role]).toEqual(['role', target]);
              calls.push('delete');
              if (scenario === 'delete-error') return { error: { message: 'delete failed' } };
              roles = roles.filter(existing => existing === role);
              return { error: null };
            } };
          } }),
          upsert: async (row: any, options: any) => {
            calls.push('upsert');
            expect(row).toEqual({ user_id: 'target-user', role: target });
            expect(options).toEqual({ onConflict: 'user_id,role' });
            if (scenario === 'upsert-error') return { error: { message: 'write failed' } };
            if (!roles.includes(row.role)) roles.push(row.role);
            return { error: null };
          },
        };
      },
    };
    const handler = await loadHandler('admin-update-user', client);
    const req = request();
    req.json = async () => ({ userId: 'target-user', action: 'update_role', role: target });
    const response = await handler(req);
    expect(calls).toEqual(scenario === 'delete-error' ? ['delete'] : ['delete', 'upsert']);
    const body = await response.json();
    if (scenario.endsWith('error')) {
      expect(response.status).toBe(500);
      expect(body.error).toBe(scenario === 'delete-error'
        ? 'Failed to remove previous role: delete failed'
        : 'Failed to update role: write failed');
    } else {
      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(roles).toEqual([target]);
    }
  }
});

test('Stripe subscription end comes from the first subscription item', async () => {
  const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400;
  const updates: any[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'test-user', email: 'test@example.test' } }, error: null }) },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({
        data: { stripe_customer_id: 'cus_test' }, error: null,
      }) }) }),
      update: (value: any) => ({ eq: async () => { updates.push(value); return { error: null }; } }),
    }),
  };
  class StripeDouble {
    customers = { list: async () => ({ data: [{ id: 'cus_test' }] }) };
    subscriptions = { list: async () => ({ data: [{
      id: 'sub_test',
      items: { data: [{ current_period_end: periodEnd, price: { recurring: { interval: 'month' } } }] },
    }] }) };
  }
  const handler = await loadHandler('check-subscription', client, StripeDouble);
  const response = await handler(request());
  const body = await response.json();
  const expectedEnd = new Date(periodEnd * 1000).toISOString();
  expect(response.status).toBe(200);
  expect(body.subscription_end).toBe(expectedEnd);
  expect(body.has_access).toBe(true);
  expect(body.days_remaining).toBe(30);
  expect(updates).toEqual([{
    subscription_status: 'active', subscription_tier: 'monthly', subscription_end: expectedEnd,
  }]);
});