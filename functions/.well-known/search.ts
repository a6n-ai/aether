import { rank, renderResults, type Entry } from '../../src/lib/search.ts';

const ORIGIN = 'https://a6n.ai';
const headers = { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' };

export const onRequestGet = async (ctx: { request: Request; env: { ASSETS: { fetch: (r: Request | URL) => Promise<Response> } } }) => {
	const url = new URL(ctx.request.url);
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 200);
	const res = await ctx.env.ASSETS.fetch(new URL('/search-index.json', url));
	if (!res.ok) return new Response(`# Search results for: ${q}\n\nSearch is unavailable. Read ${ORIGIN}/llms.txt instead.\n`, { status: 503, headers });
	const entries = (await res.json()) as Entry[];
	return new Response(renderResults(q, rank(entries, q), ORIGIN), { headers });
};
