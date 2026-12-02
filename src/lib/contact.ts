import { CONTACT_EMAIL } from './cta.ts';

export interface ContactEnv { RELAY_API_KEY?: string; RELAY_URL?: string; TURNSTILE_SECRET?: string; TURNSTILE_HOSTNAMES?: string }

export const TURNSTILE_ACTION = 'contact';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Best effort per Worker instance: Pages Functions have no shared store, so this slows one visitor down, it is not a hard cap. Turnstile is the real gate.
const recent = new Map<string, number[]>();
const LIMIT = 5, WINDOW_MS = 10 * 60_000;
export const tooMany = (ip: string, now = Date.now()) => {
	const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
	hits.push(now); recent.set(ip, hits);
	if (recent.size > 2000) for (const [k, v] of recent) if (!v.some((t) => now - t < WINDOW_MS)) recent.delete(k);
	return hits.length > LIMIT;
};

async function turnstileOk(token: unknown, env: ContactEnv, ip: string, send: typeof fetch) {
	if (typeof token !== 'string' || !token || token.length > 2048) return false;
	const hosts = new Set((env.TURNSTILE_HOSTNAMES ?? 'a6n.ai,www.a6n.ai').split(',').map((h) => h.trim()).filter(Boolean));
	try {
		const r = await send(SITEVERIFY, {
			method: 'POST',
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
			signal: AbortSignal.timeout(10_000),
			body: new URLSearchParams({ secret: env.TURNSTILE_SECRET!, response: token, ...(ip ? { remoteip: ip } : {}) }),
		});
		if (!r.ok) return false;
		const d = await r.json() as { success?: boolean; action?: string; hostname?: string };
		return d.success === true && d.action === TURNSTILE_ACTION && hosts.has(d.hostname ?? '');
	} catch { return false; }
}

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max) : '');
const oneLine = (v: string) => v.replace(/\s+/g, ' ').trim();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const EMAIL = /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]+$/;

/** The home-page form: checks it, then has Relay (a6n's own mail service) send it to hi@a6n.ai. */
export async function handleContact(request: Request, env: ContactEnv, send: typeof fetch = fetch): Promise<Response> {
	if (request.method !== 'POST') return json(405, { error: 'method' });
	const origin = request.headers.get('origin');
	if (!origin || new URL(origin).host !== new URL(request.url).host) return json(403, { error: 'origin' });

	let body: Record<string, unknown>;
	try { body = await request.json(); } catch { return json(400, { error: 'json' }); }
	if (clean(body.website, 200)) return json(200, { ok: true });   // the hidden field: only a bot fills it, so it is told all is well and nothing is sent

	const name = oneLine(clean(body.name, 100)), email = oneLine(clean(body.email, 200)), need = clean(body.need, 2000);
	if (!need) return json(400, { error: 'need' });
	if (!EMAIL.test(email)) return json(400, { error: 'email' });
	if (!env.RELAY_API_KEY || !env.TURNSTILE_SECRET) return json(503, { error: 'unavailable' });
	const ip = request.headers.get('cf-connecting-ip') ?? '';
	if (ip && tooMany(ip)) return json(429, { error: 'rate' });
	if (!(await turnstileOk(body['cf-turnstile-response'], env, ip, send))) return json(403, { error: 'turnstile' });

	const who = name || email;
	const text = `From: ${who} <${email}>\n\n${need}\n\nSent from the contact form on a6n.ai`;
	const html = `<p><strong>${esc(who)}</strong> &lt;<a href="mailto:${esc(email)}">${esc(email)}</a>&gt;</p><p style="white-space:pre-wrap">${esc(need)}</p><p style="color:#666">Sent from the contact form on a6n.ai</p>`;
	let res: Response;
	try {
		res = await send(`${env.RELAY_URL ?? 'https://relay.a6n.ai'}/api/v1/messages`, {
			method: 'POST',
			headers: { authorization: `Bearer ${env.RELAY_API_KEY}`, 'content-type': 'application/json' },
			body: JSON.stringify({
				stream: 'transactional', to: CONTACT_EMAIL, replyTo: email, fromName: 'a6n website',
				subject: `Website enquiry from ${who}`.slice(0, 150), html, text, event: 'contact-form',
				idempotencyKey: `contact-${crypto.randomUUID()}`,
			}),
		});
	} catch { return json(502, { error: 'relay' }); }
	return res.ok ? json(200, { ok: true }) : json(502, { error: 'relay' });
}
