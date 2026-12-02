import { withMarkdown404 } from '../src/lib/markdown-404.ts';

export const onRequest = async (ctx: { request: Request; next: () => Promise<Response> }) =>
	withMarkdown404(ctx.request, await ctx.next());
