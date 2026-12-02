// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite';

export default defineConfig({
	site: 'https://a6n.ai',
	trailingSlash: 'always',
	prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
	integrations: [sitemap({ filter: (page) => !page.includes('/design/') && !page.includes('/palette/') })],
	vite: { plugins: [wgslVitePlugin()] },
	fonts: [
		{
			provider: fontProviders.google(),
			name: 'Geist',
			cssVariable: '--font-factory',
			weights: [300, 400, 500, 600, 700],
			styles: ['normal'],
			fallbacks: ['system-ui', 'sans-serif'],
		},
	],
});
