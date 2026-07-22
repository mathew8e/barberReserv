<script>
	import { CalendarDays, Users, CalendarClock, CircleUser } from 'lucide-svelte';

	let { active = $bindable() } = $props();

	const tabs = [
		{ id: 'home', label: 'Domů', icon: CalendarDays },
		{ id: 'customers', label: 'Zákazníci', icon: Users },
		{ id: 'events', label: 'Služby', icon: CalendarClock },
		{ id: 'profile', label: 'Profil', icon: CircleUser }
	];
</script>

<nav
	class="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md border-t border-charcoal-700/70 bg-charcoal-900/95 backdrop-blur"
	style="padding-bottom: env(safe-area-inset-bottom, 0px)"
>
	<div class="grid grid-cols-4">
		{#each tabs as tab (tab.id)}
			<button
				type="button"
				onclick={() => (active = tab.id)}
				class="flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors"
				class:text-brass-400={active === tab.id}
				class:text-charcoal-500={active !== tab.id}
			>
				<tab.icon size={21} strokeWidth={active === tab.id ? 2.25 : 1.75} />
				{tab.label}
			</button>
		{/each}
	</div>
</nav>
