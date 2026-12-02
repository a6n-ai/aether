import { SITE } from './org.ts';

export const wantsMarkdown = (accept: string | null) => /(^|[\s,])text\/markdown\b/i.test(accept ?? '');

/** What an agent gets for a missing page: the 404 status stays, the body says what happened and where to look next. */
export const markdown404 = (path: string) => `# 404 Not Found

No page exists at \`${path.replace(/[`\r\n]/g, '')}\` on a6n.ai. The link may be old or mistyped.

Where to look instead:

- [Site overview for agents (llms.txt)](${SITE}/llms.txt)
- [Sitemap](${SITE}/sitemap-index.xml)
- [Home page](${SITE}/index.md)
- [How it works](${SITE}/how-it-works/index.md)
- [Contact](${SITE}/contact/index.md)
`;

/** Wraps a static-assets response: a 404 asked for as markdown becomes a markdown 404, everything else passes through. */
export function withMarkdown404(request: Request, response: Response): Response {
	if (response.status !== 404 || !wantsMarkdown(request.headers.get('accept'))) return response;
	return new Response(request.method === 'HEAD' ? null : markdown404(new URL(request.url).pathname), {
		status: 404,
		headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept', 'cache-control': 'no-cache' },
	});
}
