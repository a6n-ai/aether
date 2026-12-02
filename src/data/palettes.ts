// The palettes shown at /palette/. The values themselves live in tokens.css (html[data-palette="..."]); these are
// only for the picker's swatches. "ultraviolet" is the site's default, so the home page carries no attribute.
export interface PaletteInfo { id: string; name: string; note: string; night: string; ink: string; accent: string; wash: string[] }

export const PALETTES: PaletteInfo[] = [
	{ id: 'ultraviolet', name: 'Ultraviolet', note: 'The site\'s default now: electric indigo with cyan, volt lime and pink.', night: '#3a1fc4', ink: '#f2eeff', accent: '#4b2be0', wash: ['#5ef2ff', '#d7ff4a', '#ff6fd8'] },
	{ id: 'midnight', name: 'Midnight violet', note: 'Darker and deeper, with a cyan glow. The most night-mode of the family.', night: '#1b1259', ink: '#efeaff', accent: '#3a2bd0', wash: ['#7b8cff', '#5cf2ff', '#ff5fcf'] },
	{ id: 'iris', name: 'Neon iris', note: 'Brighter and bluer, with a yellow highlight. Sharp and energetic.', night: '#4b2ae8', ink: '#f1edff', accent: '#4b2ae8', wash: ['#7ee8ff', '#ffd84a', '#ff7ac8'] },
	{ id: 'grape', name: 'Grape soda', note: 'Warmer, more magenta violet with a mint highlight. Fun without being childish.', night: '#6a1fb8', ink: '#fbefff', accent: '#6a1fb8', wash: ['#ff9ae8', '#7dffd0', '#ffd84a'] },
	{ id: 'tangerine', name: 'Violet & tangerine', note: 'The same ultraviolet ground with a tangerine highlight instead of lime. Warmer, less hacker.', night: '#3a1fc4', ink: '#f2eeff', accent: '#4b2be0', wash: ['#5ef2ff', '#ff8a3d', '#ff6fd8'] },
	{ id: 'indigo', name: 'Deep indigo & coral', note: 'A calmer indigo with a coral highlight. The most grown-up of the family.', night: '#2a1f9e', ink: '#eeeaff', accent: '#3a2bc0', wash: ['#a8c0ff', '#ff9a8a', '#ffd0a0'] },
	{ id: 'royal', name: 'Royal (baseline)', note: 'The vivid blue the site had before, for comparison.', night: '#2148c4', ink: '#fff3dc', accent: '#2148c4', wash: ['#9fc0ff', '#ffb02e', '#ff7a59'] },
];
