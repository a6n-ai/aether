import { CONTACT_EMAIL } from './cta.ts';

export const SITE = 'https://a6n.ai';

export const KEYWORDS = [
	'a6n', 'custom business software', 'AI automation for small business', 'software factory',
	'business apps built for you', 'AI agents for business', 'company ontology', 'business intelligence',
];

export const ORG = {
	'@context': 'https://schema.org',
	'@type': 'Organization',
	'@id': `${SITE}/#organization`,
	name: 'a6n',
	alternateName: '(Ai)ny Management System',
	url: SITE,
	logo: `${SITE}/apple-touch-icon.png`,
	image: `${SITE}/og.png`,
	slogan: 'The (Ai)ny Management System is a software factory for your business.',
	description: 'a6n plans, builds and runs custom software for owner-run businesses, with AI inside: a company ontology, business intelligence, AI agents and custom apps, delivered by one team from the first call to every week after.',
	keywords: KEYWORDS.join(', '),
	knowsAbout: ['Custom business software', 'AI automation for small business', 'Business intelligence', 'AI agents', 'Subscription and booking apps', 'Open source software'],
	email: CONTACT_EMAIL,
	contactPoint: [{ '@type': 'ContactPoint', contactType: 'sales', email: CONTACT_EMAIL, availableLanguage: 'English', url: `${SITE}/contact/` }],
	sameAs: ['https://github.com/a6n-ai'],
};
