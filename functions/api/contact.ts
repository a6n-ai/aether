import { handleContact, type ContactEnv } from '../../src/lib/contact.ts';

export const onRequest = (ctx: { request: Request; env: ContactEnv }) => handleContact(ctx.request, ctx.env);
