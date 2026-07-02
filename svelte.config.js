import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		// Static adapter produces a plain SPA bundle that Capacitor can wrap
		// directly (webDir: "build") for the standalone iOS shell.
		adapter: adapter({
			fallback: 'index.html'
		})
	}
};

export default config;
