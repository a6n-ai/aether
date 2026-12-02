import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wantsMarkdown, markdown404, withMarkdown404 } from './markdown-404.ts';

const req = (accept?: string, method = 'GET') => new Request('https://a6n.ai/nope/', { method, headers: accept ? { accept } : {} });
const html404 = () => new Response('<h1>404</h1>', { status: 404, headers: { 'content-type': 'text/html' } });

test('wantsMarkdown reads the Accept header', () => {
	assert.equal(wantsMarkdown('text/markdown'), true);
	assert.equal(wantsMarkdown('text/html, text/markdown;q=0.9'), true);
	assert.equal(wantsMarkdown('text/html'), false);
	assert.equal(wantsMarkdown(null), false);
});

test('a missing page asked for as markdown is a markdown 404 with links', async () => {
	const res = withMarkdown404(req('text/markdown'), html404());
	assert.equal(res.status, 404);
	assert.match(res.headers.get('content-type')!, /^text\/markdown/);
	const body = await res.text();
	assert.ok(body.length > 20 && body.includes('/nope/'));
	assert.match(body, /\(https:\/\/a6n\.ai\/llms\.txt\)/);
	assert.match(body, /\(https:\/\/a6n\.ai\/sitemap-index\.xml\)/);
});

test('a missing page asked for as html, and found pages, pass through untouched', async () => {
	const miss = html404();
	assert.equal(withMarkdown404(req('text/html'), miss), miss);
	const ok = new Response('fine', { status: 200 });
	assert.equal(withMarkdown404(req('text/markdown'), ok), ok);
});

test('HEAD gets the status and headers with no body; the path cannot break the markdown', async () => {
	const res = withMarkdown404(req('text/markdown', 'HEAD'), html404());
	assert.equal(res.status, 404);
	assert.equal(await res.text(), '');
	assert.ok(!markdown404('/a`b\nc').includes('`b'));
});
