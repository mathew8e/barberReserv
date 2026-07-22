<script>
	import { onMount } from 'svelte';
	import { getAvailabilitySchedule, updateAvailabilitySchedule, isConfigured } from '$lib/cal';
	import { Loader2, Check, AlertTriangle } from 'lucide-svelte';

	const SCHEDULE_ID = import.meta.env.VITE_CALCOM_SCHEDULE_ID || 1;

	let days = $state([]);
	let loading = $state(true);
	let loadError = $state(null);
	let saving = $state(false);
	let saveError = $state(null);
	let justSaved = $state(false);

	async function load() {
		loading = true;
		loadError = null;
		try {
			const schedule = await getAvailabilitySchedule(SCHEDULE_ID);
			days = schedule.availability;
		} catch (e) {
			loadError = e.message;
		} finally {
			loading = false;
		}
	}

	onMount(load);

	async function save() {
		saving = true;
		saveError = null;
		justSaved = false;
		try {
			await updateAvailabilitySchedule(SCHEDULE_ID, days);
			justSaved = true;
			setTimeout(() => (justSaved = false), 2200);
		} catch (e) {
			saveError = e.message;
		} finally {
			saving = false;
		}
	}
</script>

<div class="space-y-5">
	<div>
		<p class="font-serif text-2xl text-parchment">Working Hours</p>
		<p class="text-sm text-charcoal-500">
			Synced to your Cal.com availability schedule
			{#if !isConfigured}<span class="text-brass-400">(mock mode)</span>{/if}
		</p>
	</div>

	{#if loading}
		<div class="flex justify-center py-16 text-charcoal-500">
			<Loader2 class="animate-spin" size={24} />
		</div>
	{:else if loadError}
		<div class="panel flex flex-col items-center gap-3 px-4 py-10 text-center">
			<AlertTriangle size={22} class="text-brass-400" />
			<p class="text-sm text-parchment">Couldn't load availability</p>
			<p class="text-xs text-charcoal-500">{loadError}</p>
			<button type="button" class="btn-ghost mt-1" onclick={load}>Retry</button>
		</div>
	{:else}
		<ul class="panel divide-y divide-charcoal-700/60">
			{#each days as day (day.day)}
				<li class="flex items-center gap-3 px-4 py-3">
					<button
						type="button"
						role="switch"
						aria-checked={day.enabled}
						aria-label={`Toggle ${day.day} availability`}
						onclick={() => (day.enabled = !day.enabled)}
						class="relative h-6 w-11 flex-none rounded-full transition-colors"
						class:bg-pine-600={day.enabled}
						class:bg-charcoal-700={!day.enabled}
					>
						<span
							class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-parchment shadow transition-transform"
							class:translate-x-5={day.enabled}
							class:translate-x-0={!day.enabled}
						></span>
					</button>
					<span class="w-24 flex-none text-sm font-medium" class:text-parchment={day.enabled} class:text-charcoal-500={!day.enabled}>
						{day.day}
					</span>
					<div class="flex flex-1 items-center justify-end gap-2">
						<input
							type="time"
							bind:value={day.startTime}
							disabled={!day.enabled}
							class="w-[5.5rem] rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-1.5 text-xs text-parchment disabled:opacity-40"
						/>
						<span class="text-charcoal-600">–</span>
						<input
							type="time"
							bind:value={day.endTime}
							disabled={!day.enabled}
							class="w-[5.5rem] rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-1.5 text-xs text-parchment disabled:opacity-40"
						/>
					</div>
				</li>
			{/each}
		</ul>

		{#if saveError}
			<p class="text-center text-xs text-brass-400">{saveError}</p>
		{/if}
		<button type="button" class="btn-brass w-full" onclick={save} disabled={saving}>
			{#if saving}
				<Loader2 size={16} class="animate-spin" /> Saving…
			{:else if justSaved}
				<Check size={16} /> Saved
			{:else}
				Save Availability
			{/if}
		</button>
	{/if}
</div>
