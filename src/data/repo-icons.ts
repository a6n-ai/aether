// A small inked drawing for each project, picked to match its name so anyone can read it: a gem for Quarry, a quill
// for Inscribe, a sun for Rays, a crown for Realm, a butterfly for Monarch, a paper plane for Relay, a clove for
// Copper + Cloves. `fill` is the offset colour block (the project's accent), `line` the ink, both on a 48 x 48 grid.
export interface RepoIcon { fill: string; line: string }

export const REPO_ICONS: Record<string, RepoIcon> = {
	Quarry: {
		fill: 'M14 20 L21 12 H31 L38 20 L26 40 Z',
		line: 'M12 18 L19 10 H29 L36 18 L24 38 Z M12 18 H36 M19 10 L17 18 L24 38 L31 18 L29 10',
	},
	Inscribe: {
		fill: 'M38 10 C28 12 18 20 16 36 C24 34 34 26 38 10 Z',
		line: 'M36 8 C26 10 16 18 14 34 C22 32 32 24 36 8 Z M14 34 L9 42 M36 8 L16 32 M30 14 L24 16 M27 19 L21 21 M23 24 L18 26',
	},
	Rays: {
		fill: 'M26 18 a8 8 0 1 0 0.01 0 Z',
		line: 'M24 17 a7 7 0 1 0 0.01 0 Z M24 13 V7 M24 35 V41 M35 24 H41 M13 24 H7 M31.8 16.2 L36 12 M31.8 31.8 L36 36 M16.2 31.8 L12 36 M16.2 16.2 L12 12',
	},
	Realm: {
		fill: 'M10 36 L12 18 L20 27 L26 14 L32 27 L40 18 L42 36 Z',
		line: 'M8 34 L10 16 L18 25 L24 12 L30 25 L38 16 L40 34 Z M8 34 H40 M9 39 H39 M10 16 m-1.4 0 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0 M24 12 m-1.4 0 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0 M38 16 m-1.4 0 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0',
	},
	Monarch: {
		fill: 'M26 26 C20 10 8 12 10 22 C11 28 20 29 26 26 Z M26 27 C34 30 40 38 35 42 C31 45 26 35 26 27 Z',
		line: 'M24 24 C18 8 6 10 8 20 C9 26 18 27 24 24 Z M24 24 C30 8 42 10 40 20 C39 26 30 27 24 24 Z M24 25 C16 28 10 36 15 40 C19 43 24 33 24 25 Z M24 25 C32 28 38 36 33 40 C29 43 24 33 24 25 Z M24 16 V36 M24 16 C22 11 20 9 18 8 M24 16 C26 11 28 9 30 8',
	},
	Relay: {
		fill: 'M8 24 L44 10 L34 42 L24 30 Z',
		line: 'M6 22 L42 8 L32 40 L22 28 Z M42 8 L22 28 M22 28 L21 38 L26 33',
	},
	'Copper + Cloves': {
		fill: 'M23 24 L29 24 L27 44 L25 44 Z',
		line: 'M24 8 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M21 18 L27 18 L25 42 L23 42 Z M17 10 C13 9 13 5 17 5 M31 10 C35 9 35 5 31 5 M20 19 C15 19 14 23 18 23 M28 19 C33 19 34 23 30 23',
	},
};
