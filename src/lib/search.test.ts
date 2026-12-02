import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rank, renderResults, type Entry } from './search.ts';
import { onRequestGet } from '../../functions/.well-known/search.ts';

const entries: Entry[] = [
	{ path: '/', title: 'a6n', desc: 'A software factory for your business.', text: 'We plan, build and run software.' },
	{ path: '/pricing/', title: 'Pricing | a6n', desc: 'What a build costs.', text: 'Fixed price per build. We quote after one call. Pricing is clear.' },
	{ path: '/how-it-works/', title: 'How it works | a6n', desc: 'Conversation, plan, build, launch.', text: 'Every project starts with a conversation.' },
];

test('rank puts the page whose title and text match first, and drops non-matches', () => {
	const hits = rank(entries, 'pricing');
	assert.equal(hits[0].path, '/pricing/');
	assert.equal(rank(entries, 'zebra').length, 0);
	assert.equal(rank(entries, '   ').length, 0);
});

test('rank honours the limit and gives a snippet from the page text', () => {
	assert.equal(rank(entries, 'build', 1).length, 1);
	assert.match(rank(entries, 'quote')[0].snippet, /quote/);
});

test('renderResults starts with the search heading and links the markdown page', () => {
	const md = renderResults('pricing', rank(entries, 'pricing'), 'https://a6n.ai');
	assert.ok(md.startsWith('# Search results for: pricing\n'));
	assert.match(md, /\(https:\/\/a6n\.ai\/pricing\/index\.md\)/);
	assert.ok(renderResults('zebra', [], 'https://a6n.ai').startsWith('# Search results for: zebra'));
	assert.ok(renderResults('', [], 'https://a6n.ai').startsWith('# Search results for: \n'));
});

test('the endpoint answers GET ?q= as markdown from the built index', async () => {
	const env = { ASSETS: { fetch: async () => new Response(JSON.stringify(entries)) } };
	const res = await onRequestGet({ request: new Request('https://a6n.ai/.well-known/search?q=pricing'), env });
	assert.equal(res.status, 200);
	assert.match(res.headers.get('content-type')!, /^text\/markdown/);
	assert.ok((await res.text()).startsWith('# Search results for: pricing'));
});

test('the endpoint says so when the index is missing', async () => {
	const env = { ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
	const res = await onRequestGet({ request: new Request('https://a6n.ai/.well-known/search?q=x'), env });
	assert.equal(res.status, 503);
	assert.ok((await res.text()).startsWith('# Search results for: x'));
});
