import { readFileSync, existsSync, statSync } from 'node:fs';

const failures: string[] = [];
const check = (ok: boolean, message: string) => {
	if (!ok) failures.push(message);
};

const file = 'dist/index.html';
if (!existsSync(file)) {
	console.error(`FAIL: ${file} missing, run npm run build first`);
	process.exit(1);
}
const html = readFileSync(file, 'utf8');
const markup = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
const ariaLabels = [...markup.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]);
const visible = markup.replace(/<[^>]+>/g, ' ') + ' ' + ariaLabels.join(' ');

const BANNED = ['API', 'LLM', 'agentic', 'platform', 'SaaS', 'tech stack', 'integration', 'backend', 'webhook', 'AI-powered', 'AI-native', 'Aether'];
const clients = [...readFileSync('src/data/clients.ts', 'utf8').matchAll(/slug: '([^']+)',\s*(?:url: '([^']+)',)?/g)].map((m) => ({ slug: m[1], url: m[2] }));
const PAGES = ['index.html', 'how-it-works/index.html', 'factory/index.html', 'what-we-make/index.html', ...clients.map((c) => `clients/${c.slug}/index.html`)];
for (const page of PAGES) {
	const path = `dist/${page}`;
	if (!existsSync(path)) {
		check(false, `${page} missing`);
		continue;
	}
	const raw = readFileSync(path, 'utf8');
	const body = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
	const text = body.replace(/<[^>]+>/g, ' ') + ' ' + [...body.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ');
	for (const word of BANNED) check(!new RegExp(`\\b${word}\\b`, 'i').test(text), `${page}: banned word in copy: ${word}`);
	check(/href="mailto:hi@a6n\.ai\?subject=Book%20a%20call/.test(body), `${page}: no Book a call mailto link`);
	check((body.match(/<h1[\s>]/g) ?? []).length === 1, `${page}: expected exactly one <h1>`);
	check(/<html[^>]*lang="en"/.test(raw), `${page}: missing <html lang="en">`);
	const liveUrl = clients.find((c) => page === `clients/${c.slug}/index.html`)?.url;
	if (liveUrl) check(body.includes(`href="${liveUrl}"`), `${page}: no link to the live site ${liveUrl}`);
	for (const img of body.matchAll(/<img[^>]*class="still"[^>]*>/g)) check((img[0].match(/alt="([^"]*)"/)?.[1] ?? '').length >= 40, `${page}: a stop's still needs a 40+ char alt`);
	for (const phrase of ['until it arrives', 'bookings, delivery and messages are parts']) {
		check(!text.includes(phrase), `${page}: overpromising copy: "${phrase}"`);
	}
}
check(/What is a6n\?/.test(readFileSync('dist/how-it-works/index.html', 'utf8')), 'the "What is a6n?" answer is missing from how it works');
const mainNav = markup.match(/<nav class="nav[^"]*"[\s\S]*?<\/nav>/)?.[0] ?? '';
for (const href of ['/factory/', '/how-it-works/', '/what-we-make/', '/open-source/']) check(mainNav.includes(`href="${href}"`), `nav on index must link ${href}`);
// home: the software factory page
check(/\(Ai\)ny Management System[\s\S]{0,40}software factory/.test(visible), 'brand line missing');
const css = [...html.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => readFileSync('dist' + m[1], 'utf8')).join('') + html;
check(/color-scheme:\s*light/.test(css), 'page must set color-scheme: light');
check(/Geist/.test(css) && !/Manrope/.test(css), 'site font must be Geist, not Manrope');
check(/<h1[^>]*>[^]*?slows your business down[^]*?<\/h1>/i.test(markup) && !/<h1[^>]*>(?:(?!<\/h1>)[^])*software factory/i.test(markup), 'home h1 must lead with the owner outcome and keep the jargon out of the hero');
check(/class="hz hz-draw[\s\S]*<canvas class="hz-canvas"[\s\S]*Leonardo da Vinci[\s\S]*Public domain/.test(markup), 'home hero must be the drawing hero with a canvas and a public-domain credit');
const sections = ['class="hz hz-draw', 'class="lit', 'id="parts"', 'id="how"', 'id="clients"', 'id="log"', 'id="faq"', 'id="talk"'].map((m) => markup.indexOf(m));
check(sections.every((i, n) => i > 0 && (n === 0 || i > sections[n - 1])), 'home must run hero, statement, parts, how it works, clients, output log, faq, closing');
const clientsSection = markup.slice(markup.indexOf('id="clients"'), markup.indexOf('id="log"'));
for (const name of ['TiffinGrab', 'Xplorers', 'Copper + Cloves', 'HealthGrab']) check(clientsSection.includes(name), `home clients section must name ${name}`);
const openSection = existsSync('dist/open-source/index.html') ? readFileSync('dist/open-source/index.html', 'utf8') : '';
for (const href of ['https://rays.a6n.ai', 'https://github.com/a6n-ai/inscribe', 'https://github.com/a6n-ai/rays']) check(openSection.includes(`href="${href}"`), `open source page must link ${href}`);
check(/Tell us what\s*(<br>)?\s*you need\./.test(markup), 'missing closing call heading');
check(/Tell us what\s+you need/.test(visible) && /id="need"/.test(markup), 'closing form must ask for one sentence');
check(['vitruvian-cream', 'flight-cream', 'deluge-cream', 'adam-navy', 'flight-navy', 'vitruvian-navy'].every((n) => existsSync(`public/art/stamp-${n}.webp`)), 'ink stamps public/art/stamp-*.webp missing');
check(existsSync('public/art/hero-draw.jpg') && statSync('public/art/hero-draw.jpg').size < 300 * 1024, 'hero fallback still public/art/hero-draw.jpg missing or over 300 KB');
for (const f of ['deluge', 'vitruvian', 'flight', 'adam']) check(existsSync(`public/art/ink-${f}.webp`) && statSync(`public/art/ink-${f}.webp`).size < 400 * 1024, `ink map public/art/ink-${f}.webp missing or over 400 KB`);
const ds = existsSync('dist/design/index.html') ? readFileSync('dist/design/index.html', 'utf8') : '';
check(/name="robots" content="noindex"/.test(ds) && /btn-secondary/.test(ds) && /--a6n-night/.test(ds), 'the /design/ style guide must exist, render the components and stay noindex');
check(!/\/design\//.test(readFileSync('dist/llms.txt', 'utf8')) && !/\/design\//.test(readFileSync('dist/sitemap-0.xml', 'utf8')), 'the /design/ page must stay out of llms.txt and the sitemap');
check(/class="btn btn-lg btn-pill"/.test(markup) && /data-surface="dark"/.test(markup), 'home hero must use the design-system buttons on a dark surface');
const homeJs = [...html.matchAll(/src="(\/_astro\/[^"]+\.js)"/g)].reduce((n, m) => n + statSync('dist' + m[1]).size, 0);
check(homeJs < 200 * 1024, `home entry scripts are ${(homeJs / 1024).toFixed(0)} KB raw, limit 200 KB (keep big data in lazy chunks)`);
const showcase = existsSync('dist/open-source/index.html') ? readFileSync('dist/open-source/index.html', 'utf8') : '';
for (const repo of ['https://github.com/a6n-ai/monarch', 'https://github.com/a6n-ai/inscribe', 'https://github.com/a6n-ai/relay', 'https://github.com/a6n-ai/rays', 'https://github.com/a6n-ai/realm']) check(showcase.includes(`href="${repo}"`), `showcase must link ${repo}`);
check(/Quarry/.test(showcase) && !showcase.includes('github.com/a6n-ai/quarry'), 'open source page must list Quarry without a link (private repo)');

// trust pages: real content, linked from the footer, in the sitemap
for (const page of ['about', 'contact', 'privacy']) {
	const f = `dist/${page}/index.html`;
	check(existsSync(f), `${page} page missing`);
	if (!existsSync(f)) continue;
	const html = readFileSync(f, 'utf8');
	const text = (html.match(/<article[\s\S]*?<\/article>/)?.[0] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
	check(text.length >= 500, `${page} page needs at least 500 characters of content (has ${text.length})`);
	check(readFileSync('dist/index.html', 'utf8').includes(`href="/${page}/"`), `footer must link /${page}/`);
	check(readFileSync('dist/sitemap-0.xml', 'utf8').includes(`https://a6n.ai/${page}/`), `sitemap must list /${page}/`);
}

// organisation data every page carries: description, logo, sameAs, contactPoint, keywords
const orgLd = JSON.parse(readFileSync('dist/index.html', 'utf8').match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"Organization"[\s\S]*?)<\/script>/)?.[1] ?? 'null');
check(!!orgLd, 'home page must carry Organization JSON-LD');
if (orgLd) {
	check(typeof orgLd.description === 'string' && orgLd.description.length > 50, 'Organization needs a description');
	check(!!orgLd.logo && !!orgLd.sameAs?.length, 'Organization needs logo and sameAs');
	check(orgLd.contactPoint?.[0]?.email === 'hi@a6n.ai' && !!orgLd.contactPoint?.[0]?.contactType, 'Organization needs contactPoint with email and contactType');
	check(!!orgLd.keywords && !!orgLd.knowsAbout?.length, 'Organization needs keywords and knowsAbout');
}
check(/<meta name="keywords" content="[^"]*a6n/.test(readFileSync('dist/index.html', 'utf8')), 'home page needs a keywords meta tag');
check(existsSync('functions/_middleware.ts'), 'the markdown 404 function must exist');
check(/class="cf-turnstile"[^>]*data-sitekey="0x4[^"]+"[^>]*data-action="contact"/.test(readFileSync('dist/index.html', 'utf8')), 'the contact form needs its Turnstile widget');
check(existsSync('functions/api/contact.ts'), 'the contact form function must exist');
const head = readFileSync('dist/index.html', 'utf8');
check(/<meta name="agent:endpoint" content="https:\/\/a6n\.ai\/\.well-known\/search\?q=\{query\}"/.test(head), 'every page advertises the search endpoint in its head');
check(['agent:method', 'agent:instructions', 'agent:documentation'].every((n) => head.includes(`<meta name="${n}"`)), 'the head needs agent:method, agent:instructions and agent:documentation');
check(existsSync('functions/.well-known/search.ts') && existsSync('dist/search-index.json'), 'the search function and its index must exist');
check(/^---\nagent:\n  endpoint: https:\/\/a6n\.ai\/\.well-known\/search\?q=\{query\}/.test(readFileSync('dist/index.md', 'utf8')), 'markdown pages start with the agent: front matter');
check(/<input[^>]*name="website"[^>]*tabindex="-1"/.test(readFileSync('dist/index.html', 'utf8')), 'the contact form needs its hidden bot-trap field');

if (failures.length) {
	for (const f of failures) console.error(`FAIL: ${f}`);
	process.exit(1);
}
console.log('check-site: all passed');
