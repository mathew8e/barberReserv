<script>
	import { barberProfile } from '$lib/stores';
	import { CalendarDays, Scissors } from 'lucide-svelte';
</script>

<svelte:head>
	<title>{$barberProfile.shopName}</title>
</svelte:head>

<div class="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-10 px-6 text-center">
	<div>
		<p class="font-serif text-4xl text-parchment">{$barberProfile.shopName}</p>
		<p class="mt-2 text-sm text-charcoal-500">Proof of concept pro samostatného holiče, poháněno Cal.com.</p>
	</div>

	<div class="w-full space-y-3">
		<a href="/book" class="btn-brass w-full">
			<CalendarDays size={16} /> Rezervovat termín
		</a>
		<a href="/barber" class="btn-ghost w-full">
			<Scissors size={16} /> Otevřít přehled holiče
		</a>
	</div>
</div>
