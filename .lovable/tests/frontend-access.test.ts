import { expect, test } from 'bun:test';
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const transpiler = new Bun.Transpiler({
  loader: 'tsx',
  tsconfig: JSON.stringify({ compilerOptions: {
    jsx: 'react', jsxFactory: 'h', jsxFragmentFactory: 'Fragment',
  } }),
});

async function loadFunction(path: string, name: string, bindings: Record<string, any>) {
  const source = await Bun.file(new URL(`../../${path}`, import.meta.url)).text();
  const withoutImports = source.replace(/^import[\s\S]*?;\r?\n/gm, '');
  const code = transpiler.transformSync(withoutImports)
    .replace(/^export /gm, '');
  return new Function(...Object.keys(bindings), `${code}\nreturn ${name};`)(...Object.values(bindings));
}

test('Paywall keeps valid access, blocks suspended users and retries unknown access', async () => {
  const auth: any = { user: { id: 'user-a' }, loading: false };
  const subscription: any = { subscription: null, error: null };
  const admin: any = { isAdmin: false, isLoading: false, error: null };
  let subscriptionRetries = 0;
  let adminRetries = 0;
  let timer: any;
  const buttons: any[] = [];
  subscription.checkSubscription = () => { subscriptionRetries++; };
  admin.refetch = () => { adminRetries++; };
  const Box = ({ children }: any) => h('div', null, children);
  const Button = (props: any) => { buttons.push(props); return h('button', props); };
  const bindings: any = {
    h, Fragment,
    useEffect: (effect: any) => effect(),
    useNavigate: () => () => {},
    useAuth: () => auth,
    useSubscription: () => subscription,
    useAdmin: () => admin,
    Button,
    setTimeout: (callback: any, delay: number) => { timer = { callback, delay }; return 1; },
    clearTimeout: () => {},
  };
  for (const name of ['Card', 'CardContent', 'CardDescription', 'CardFooter', 'CardHeader', 'CardTitle', 'Badge', 'Clock', 'Crown', 'AlertTriangle', 'Loader2']) bindings[name] = Box;
  const Guard = await loadFunction('src/components/PaywallGuard.tsx', 'PaywallGuard', bindings);
  const render = () => renderToStaticMarkup(Guard({ children: h('div', null, 'protected-content') }));

  expect(render()).not.toContain('protected-content');
  subscription.error = new Error('Offline');
  expect(render()).not.toContain('protected-content');
  expect(buttons.length).toBe(1);
  buttons[0].onClick();
  expect([subscriptionRetries, adminRetries]).toEqual([1, 1]);

  subscription.subscription = { has_access: true, access_type: 'subscription' };
  admin.isLoading = true;
  expect(render()).toContain('protected-content');
  subscription.subscription = { has_access: false, access_type: 'expired' };
  admin.isLoading = false;
  expect(render()).not.toContain('protected-content');
  admin.isAdmin = true;
  expect(render()).toContain('protected-content');
  subscription.subscription = { has_access: false, access_type: 'suspended' };
  expect(render()).not.toContain('protected-content');

  admin.isAdmin = false;
  admin.error = new Error('Role check failed');
  subscription.subscription = null;
  timer = null;
  render();
  expect(timer.delay).toBe(5000);
  timer.callback();
  expect(adminRetries).toBe(2);
  auth.user = null;
  expect(render()).not.toContain('protected-content');
});

test('Subscription errors do not grant access or discard the last valid status; user changes clear it', async () => {
  let auth: any = { user: { id: 'user-a' }, session: { access_token: 'local-test-token' } };
  const states: any[] = [];
  const previousDeps: any[][] = [];
  const effects: any[] = [];
  let stateIndex = 0;
  let effectIndex = 0;
  let response: any = { data: null, error: { message: 'Offline' } };
  const hook = await loadFunction('src/hooks/useSubscription.tsx', 'useSubscription', {
    useAuth: () => auth,
    useState: (initial: any) => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (next: any) => { states[index] = next; }];
    },
    useCallback: (callback: any) => callback,
    useEffect: (effect: any, deps: any[]) => {
      const index = effectIndex++;
      if (!previousDeps[index] || deps.some((value, i) => value !== previousDeps[index][i])) effects.push(effect);
      previousDeps[index] = deps;
    },
    supabase: { functions: { invoke: async () => response } },
    console: { error() {} },
    window: { location: { search: '' } },
    setInterval: () => 1, clearInterval() {}, setTimeout: () => 1,
  });
  const render = () => { stateIndex = 0; effectIndex = 0; return hook(); };
  const flushEffects = async () => { for (const effect of effects.splice(0)) effect(); await Promise.resolve(); await Promise.resolve(); };
  render();
  await flushEffects();
  expect(states[0]).toBeNull();
  expect(states[2]).toBeInstanceOf(Error);
  response = { data: { has_access: true, access_type: 'subscription' }, error: null };
  await render().checkSubscription();
  const lastValid = states[0];
  response = { data: null, error: { message: 'Offline' } };
  await render().checkSubscription();
  expect(states[0]).toBe(lastValid);
  expect(states[2]).toBeInstanceOf(Error);
  auth = { user: { id: 'user-b' }, session: { access_token: 'second-local-token' } };
  render();
  await flushEffects();
  expect(states[0]).toBeNull();
});