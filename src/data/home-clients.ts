import { CLIENTS } from './clients';

export interface HomeClient {
	name: string;
	colour: string;
	kind: string;
	where: string;
	line: string;
	href?: string;
	site: string;
	soon?: boolean;
}

const COLOUR: Record<string, string> = { tiffingrab: '--butter', xplorers: '--cobalt', 'copper-cloves': '--coral' };

// The three live clients come from clients.ts. HealthGrab is not live yet, so it stays out of the client pages.
export const HOME_CLIENTS: HomeClient[] = [
	...CLIENTS.map((c) => ({
		name: c.name,
		colour: COLOUR[c.slug],
		kind: c.kind,
		where: c.where,
		line: c.line,
		href: `/clients/${c.slug}/`,
		site: c.url!,
	})),
	{
		name: 'HealthGrab',
		colour: '--teal',
		kind: 'Healthy meal plans, delivered',
		where: 'Greater Toronto Area',
		line: 'A healthy-eating plan with one or two deliveries a week, built on the same system as TiffinGrab.',
		site: 'https://health.tiffingrab.ca',
		soon: true,
	},
];
