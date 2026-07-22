<script>
	import { barberProfile } from '$lib/stores';
	import { isConfigured } from '$lib/cal';
	import { MapPin, ShieldCheck, ShieldAlert, LogOut, Store } from 'lucide-svelte';
</script>

<div class="space-y-5">
	<div>
		<p class="font-serif text-2xl text-parchment">Profil</p>
		<p class="text-sm text-charcoal-500">Údaje o salonu a stav připojení</p>
	</div>

	<div class="panel flex flex-col items-center gap-3 px-5 py-8 text-center">
		<span class="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brass-300 to-brass-500 font-serif text-2xl text-charcoal-950">
			{$barberProfile.barberName
				.split(' ')
				.map((p) => p[0])
				.join('')}
		</span>
		<div>
			<p class="font-serif text-lg text-parchment">{$barberProfile.barberName}</p>
			<p class="text-sm text-charcoal-500">{$barberProfile.shopName}</p>
		</div>
	</div>

	<div class="panel divide-y divide-charcoal-700/60">
		<div class="flex items-center gap-3 px-4 py-3">
			<Store size={18} class="flex-none text-brass-300" />
			<div class="min-w-0">
				<p class="text-xs text-charcoal-500">Název salonu</p>
				<p class="truncate text-sm text-parchment">{$barberProfile.shopName}</p>
			</div>
		</div>
		<div class="flex items-center gap-3 px-4 py-3">
			<MapPin size={18} class="flex-none text-brass-300" />
			<div class="min-w-0">
				<p class="text-xs text-charcoal-500">Adresa</p>
				<p class="truncate text-sm text-parchment">{$barberProfile.address}</p>
			</div>
		</div>
		<div class="flex items-center gap-3 px-4 py-3">
			{#if isConfigured}
				<ShieldCheck size={18} class="flex-none text-pine-400" />
				<div>
					<p class="text-xs text-charcoal-500">Cal.com</p>
					<p class="text-sm text-parchment">Připojeno</p>
				</div>
			{:else}
				<ShieldAlert size={18} class="flex-none text-brass-400" />
				<div>
					<p class="text-xs text-charcoal-500">Cal.com</p>
					<p class="text-sm text-parchment">Běží na testovacích datech — pro ostrý provoz přidejte VITE_CALCOM_API_KEY</p>
				</div>
			{/if}
		</div>
	</div>

	<button type="button" class="btn-ghost w-full">
		<LogOut size={16} /> Odhlásit se
	</button>
</div>
