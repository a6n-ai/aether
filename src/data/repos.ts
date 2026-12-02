export interface Repo {
	name: string;
	letter: string;
	colour: string;
	description: string;
	tags: string[];
	repo: string | null;
	site: string | null;
	soon?: boolean;
	plain?: string;
	runs?: { name: string; href: string }[];
}

export const REPOS: Repo[] = [
	{
		name: 'Quarry',
		letter: 'Q',
		colour: '--butter',
		plain: "A Mac app for browsing a business's data tables, fast.",
		description: 'A native macOS database viewer for PostgreSQL, MySQL and SQLite, with SSH tunnels.',
		tags: ['Rust', 'macOS'],
		repo: null,
		site: null,
		soon: true,
	},
	{
		name: 'Inscribe',
		letter: 'I',
		colour: '--cobalt',
		plain: 'A notebook that lets AI coding helpers remember what they learned.',
		description: 'A local-first memory engine for coding agents. Works with Claude Code, Codex and Gemini CLI.',
		tags: ['Apache-2.0', 'Go'],
		repo: 'https://github.com/a6n-ai/inscribe',
		site: null,
	},
	{
		name: 'Rays',
		letter: 'R',
		colour: '--coral',
		plain: 'Sorts every download into the right folder on your Mac.',
		description: 'A macOS download manager that sorts every download with on-device AI. One CLI, with an MCP server.',
		tags: ['AGPL-3.0', 'Rust'],
		repo: 'https://github.com/a6n-ai/rays',
		site: 'https://rays.a6n.ai',
	},
	{
		name: 'Realm',
		letter: 'R',
		colour: '--teal',
		plain: 'The shared engine behind TiffinGrab, Xplorers and our other client apps.',
		description: 'One codebase for many client apps: subscriptions, deliveries, payments, classes, members and a staff CRM.',
		tags: ['AGPL-3.0', 'TypeScript'],
		repo: 'https://github.com/a6n-ai/realm',
		site: null,
		runs: [
			{ name: 'TiffinGrab', href: '/clients/tiffingrab/' },
			{ name: 'Xplorers', href: '/clients/xplorers/' },
			{ name: 'Copper + Cloves', href: '/clients/copper-cloves/' },
		],
	},
	{
		name: 'Monarch',
		letter: 'M',
		colour: '--teal',
		plain: 'A switchboard for AI: sends each request to the right system.',
		description: 'An AI gateway that routes each request to the right product or client system.',
		tags: ['AI gateway'],
		repo: 'https://github.com/a6n-ai/monarch',
		site: null,
	},
	{
		name: 'Relay',
		letter: 'R',
		colour: '--lilac',
		plain: 'One inbox for every email and message your business sends.',
		description: 'An operator console for email and notifications: outbox, mailbox conversations, campaigns.',
		tags: ['AGPL-3.0', 'TypeScript'],
		repo: 'https://github.com/a6n-ai/relay',
		site: null,
	},
];
