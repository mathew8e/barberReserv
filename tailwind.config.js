/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			fontFamily: {
				serif: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
				sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif']
			},
			colors: {
				charcoal: {
					950: '#0b0d0e',
					900: '#131619',
					800: '#1b1f23',
					700: '#262b30',
					600: '#33393f',
					500: '#484f57'
				},
				pine: {
					900: '#182420',
					800: '#213229',
					700: '#2d4436',
					600: '#3c5a46',
					500: '#4e7259',
					400: '#6c8f78'
				},
				wood: {
					900: '#2a1c13',
					700: '#4a3423',
					500: '#6b4a30',
					300: '#a1795a'
				},
				brass: {
					300: '#e4c98a',
					400: '#d3b06a',
					500: '#c19a4c'
				},
				parchment: '#efe9df'
			},
			boxShadow: {
				felt: 'inset 0 1px 2px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.03)'
			},
			borderRadius: {
				xl2: '1.25rem'
			}
		}
	},
	plugins: []
};
