import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleContact, tooMany } from './contact.ts';

const ENV = { RELAY_API_KEY: 'rk_test_1', TURNSTILE_SECRET: 'ts_secret' };
const post = (body: unknown, headers: Record<string, string> = {}) =>
	new Request('https://a6n.ai/api/contact', { method: 'POST', headers: { origin: 'https://a6n.ai', 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const GOOD = { name: 'Asha Rao', email: 'asha@shop.test', need: 'We need a way to track orders.', 'cf-turnstile-response': 'tok' };
type Verdict = { success: boolean; action?: string; hostname?: string };
const PASS: Verdict = { success: true, action: 'contact', hostname: 'a6n.ai' };
const spy = (status = 202, verdict: Verdict = PASS) => {
	const calls: { url: string; init: RequestInit }[] = [];
	const f = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return url.includes('siteverify') ? Response.json(verdict) : new Response('{}', { status }); }) as unknown as typeof fetch;
	return { calls, relay: () => calls.filter((c) => !c.url.includes('siteverify')), f };
};

test('a good message goes to Relay, addressed to hi@a6n.ai with the visitor as reply-to', async () => {
	const s = spy();
	const res = await handleContact(post(GOOD), ENV, s.f);
	assert.equal(res.status, 200);
	assert.equal(s.relay()[0].url, 'https://relay.a6n.ai/api/v1/messages');
	assert.equal((s.relay()[0].init.headers as Record<string, string>).authorization, 'Bearer rk_test_1');
	const sent = JSON.parse(s.relay()[0].init.body as string);
	assert.equal(sent.to, 'hi@a6n.ai');
	assert.equal(sent.replyTo, 'asha@shop.test');
	assert.equal(sent.stream, 'transactional');
	assert.match(sent.text, /track orders/);
	assert.match(sent.idempotencyKey, /^contact-/);
});

test('what the visitor typed is escaped in the html and cannot break the subject line', async () => {
	const s = spy();
	await handleContact(post({ ...GOOD, name: 'A\r\nBcc: x@y.test', need: '<script>alert(1)</script>' }), ENV, s.f);
	const sent = JSON.parse(s.relay()[0].init.body as string);
	assert.ok(!sent.html.includes('<script>'));
	assert.ok(!/[\r\n]/.test(sent.subject));
});

test('missing or bad fields are a 400 and nothing is sent', async () => {
	const s = spy();
	assert.equal((await handleContact(post({ ...GOOD, need: '  ' }), ENV, s.f)).status, 400);
	assert.equal((await handleContact(post({ ...GOOD, email: 'nope' }), ENV, s.f)).status, 400);
	assert.equal((await handleContact(post('not json'), ENV, s.f)).status, 400);
	assert.equal(s.relay().length, 0);
});

test('the hidden field catches bots: told ok, nothing sent', async () => {
	const s = spy();
	assert.equal((await handleContact(post({ ...GOOD, website: 'http://spam.test' }), ENV, s.f)).status, 200);
	assert.equal(s.relay().length, 0);
});

test('only the site itself may post, and only POST', async () => {
	const s = spy();
	assert.equal((await handleContact(post(GOOD, { origin: 'https://evil.test' }), ENV, s.f)).status, 403);
	assert.equal((await handleContact(new Request('https://a6n.ai/api/contact'), ENV, s.f)).status, 405);
	assert.equal(s.relay().length, 0);
});

test('Turnstile: no token, a failed check, the wrong action or the wrong site is a 403 and nothing is sent', async () => {
	const none = spy();
	assert.equal((await handleContact(post({ ...GOOD, 'cf-turnstile-response': '' }), ENV, none.f)).status, 403);
	for (const v of [{ success: false }, { ...PASS, action: 'login' }, { ...PASS, hostname: 'evil.test' }, { ...PASS, hostname: 'localhost' }]) {
		const s = spy(202, v);
		assert.equal((await handleContact(post(GOOD), ENV, s.f)).status, 403);
		assert.equal(s.relay().length, 0);
	}
});

test('Turnstile: the secret and the visitor token go to siteverify; a local run can name its own hostnames', async () => {
	const s = spy(202, { ...PASS, hostname: 'localhost' });
	const res = await handleContact(post(GOOD, { 'cf-connecting-ip': '203.0.113.9' }), { ...ENV, TURNSTILE_HOSTNAMES: 'localhost' }, s.f);
	assert.equal(res.status, 200);
	const form = String(s.calls[0].init.body);
	assert.match(form, /secret=ts_secret/); assert.match(form, /response=tok/); assert.match(form, /remoteip=203\.0\.113\.9/);
});

test('one visitor is slowed down after five tries in ten minutes', () => {
	const t0 = Date.now();
	const results = Array.from({ length: 7 }, () => tooMany('198.51.100.7', t0));
	assert.deepEqual(results, [false, false, false, false, false, true, true]);
	assert.equal(tooMany('198.51.100.7', t0 + 11 * 60_000), false);
	assert.equal(tooMany('198.51.100.8', t0), false);
});

test('no key is a 503, a Relay failure is a 502', async () => {
	assert.equal((await handleContact(post(GOOD), {}, spy().f)).status, 503);
	assert.equal((await handleContact(post(GOOD), { RELAY_API_KEY: 'k' }, spy().f)).status, 503);
	assert.equal((await handleContact(post(GOOD), ENV, spy(500).f)).status, 502);
	const boom = (async (url: string) => { if (url.includes('siteverify')) return Response.json(PASS); throw new Error('net'); }) as unknown as typeof fetch;
	assert.equal((await handleContact(post(GOOD), ENV, boom)).status, 502);
});
