<script>
	import { onMount } from 'svelte';
	import {
		getEventTypes,
		createEventType,
		patchEventTypeDuration,
		getAvailabilitySchedule,
		updateAvailabilitySchedule,
		isConfigured
	} from '$lib/cal';
	import { Loader2, Check, AlertTriangle, Plus } from 'lucide-svelte';

	const SCHEDULE_ID = import.meta.env.VITE_CALCOM_SCHEDULE_ID || 1;

	// Cal.com's schedule API requires exact English day names (see cal.js) —
	// this maps them to Czech only for display, never for the API payload.
	const DAY_LABEL_CS = {
		Monday: 'Pondělí',
		Tuesday: 'Úterý',
		Wednesday: 'Středa',
		Thursday: 'Čtvrtek',
		Friday: 'Pátek',
		Saturday: 'Sobota',
		Sunday: 'Neděle'
	};

	// Services (event types)
	let services = $state([]);
	let servicesLoading = $state(true);
	let servicesError = $state(null);
	let newTitle = $state('');
	let newLength = $state(30);
	let addingService = $state(false);
	let savingServiceId = $state(null);

	// Availability (working hours)
	let days = $state([]);
	let hoursLoading = $state(true);
	let hoursLoadError = $state(null);
	let savingHours = $state(false);
	let hoursSaveError = $state(null);
	let hoursJustSaved = $state(false);

	async function loadServices() {
		servicesLoading = true;
		servicesError = null;
		try {
			services = await getEventTypes();
		} catch (e) {
			servicesError = e.message;
		} finally {
			servicesLoading = false;
		}
	}

	async function loadHours() {
		hoursLoading = true;
		hoursLoadError = null;
		try {
			const schedule = await getAvailabilitySchedule(SCHEDULE_ID);
			days = schedule.availability;
		} catch (e) {
			hoursLoadError = e.message;
		} finally {
			hoursLoading = false;
		}
	}

	onMount(() => {
		loadServices();
		loadHours();
	});

	async function addService() {
		if (!newTitle.trim() || !newLength || newLength <= 0) return;
		addingService = true;
		try {
			const created = await createEventType({ title: newTitle.trim(), lengthInMinutes: Number(newLength) });
			services = [...services, created];
			newTitle = '';
			newLength = 30;
		} catch (e) {
			servicesError = e.message;
		} finally {
			addingService = false;
		}
	}

	async function saveServiceLength(service) {
		savingServiceId = service.id;
		try {
			await patchEventTypeDuration(service.id, Number(service.lengthInMinutes));
		} catch (e) {
			servicesError = e.message;
		} finally {
			savingServiceId = null;
		}
	}

	async function saveHours() {
		savingHours = true;
		hoursSaveError = null;
		hoursJustSaved = false;
		try {
			await updateAvailabilitySchedule(SCHEDULE_ID, days);
			hoursJustSaved = true;
			setTimeout(() => (hoursJustSaved = false), 2200);
		} catch (e) {
			hoursSaveError = e.message;
		} finally {
			savingHours = false;
		}
	}
</script>

<div class="space-y-8">
	<div>
		<p class="font-serif text-2xl text-parchment">Služby a dostupnost</p>
		<p class="text-sm text-charcoal-500">
			Služby a pracovní doba, synchronizováno s Cal.com
			{#if !isConfigured}<span class="text-brass-400">(testovací režim)</span>{/if}
		</p>
	</div>

	<section class="space-y-3">
		<p class="text-sm font-medium text-parchment">Služby</p>

		{#if servicesLoading}
			<div class="flex justify-center py-10 text-charcoal-500">
				<Loader2 class="animate-spin" size={22} />
			</div>
		{:else if servicesError}
			<div class="panel flex flex-col items-center gap-3 px-4 py-8 text-center">
				<AlertTriangle size={20} class="text-brass-400" />
				<p class="text-sm text-parchment">Služby se nepodařilo načíst</p>
				<p class="text-xs text-charcoal-500">{servicesError}</p>
				<button type="button" class="btn-ghost mt-1" onclick={loadServices}>Zkusit znovu</button>
			</div>
		{:else}
			<ul class="panel divide-y divide-charcoal-700/60">
				{#each services as service (service.id)}
					<li class="flex items-center gap-3 px-4 py-3">
						<span class="flex-1 truncate text-sm font-medium text-parchment">{service.title}</span>
						<input
							type="number"
							min="5"
							step="5"
							bind:value={service.lengthInMinutes}
							onchange={() => saveServiceLength(service)}
							class="w-16 rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-1.5 text-center text-xs text-parchment"
						/>
						<span class="w-8 flex-none text-xs text-charcoal-500">min</span>
						{#if savingServiceId === service.id}
							<Loader2 size={14} class="animate-spin text-charcoal-500" />
						{/if}
					</li>
				{/each}
			</ul>

			<div class="panel flex items-center gap-2 p-3">
				<input
					type="text"
					placeholder="Název nové služby"
					bind:value={newTitle}
					class="min-w-0 flex-1 rounded-lg border border-charcoal-700 bg-charcoal-800 px-3 py-2 text-sm text-parchment placeholder:text-charcoal-600"
				/>
				<input
					type="number"
					min="5"
					step="5"
					bind:value={newLength}
					class="w-16 flex-none rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-2 text-center text-sm text-parchment"
				/>
				<button
					type="button"
					aria-label="Přidat službu"
					onclick={addService}
					disabled={addingService || !newTitle.trim()}
					class="flex-none rounded-lg bg-brass-400 p-2 text-charcoal-950 transition active:scale-90 disabled:opacity-40"
				>
					{#if addingService}
						<Loader2 size={16} class="animate-spin" />
					{:else}
						<Plus size={16} />
					{/if}
				</button>
			</div>
		{/if}
	</section>

	<section class="space-y-3">
		<p class="text-sm font-medium text-parchment">Dostupnost</p>

		{#if hoursLoading}
			<div class="flex justify-center py-10 text-charcoal-500">
				<Loader2 class="animate-spin" size={22} />
			</div>
		{:else if hoursLoadError}
			<div class="panel flex flex-col items-center gap-3 px-4 py-8 text-center">
				<AlertTriangle size={20} class="text-brass-400" />
				<p class="text-sm text-parchment">Dostupnost se nepodařilo načíst</p>
				<p class="text-xs text-charcoal-500">{hoursLoadError}</p>
				<button type="button" class="btn-ghost mt-1" onclick={loadHours}>Zkusit znovu</button>
			</div>
		{:else}
			<ul class="panel divide-y divide-charcoal-700/60">
				{#each days as day (day.day)}
					<li class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
						<button
							type="button"
							role="switch"
							aria-checked={day.enabled}
							aria-label={`Přepnout dostupnost: ${DAY_LABEL_CS[day.day]}`}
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
						<span class="flex-1 text-sm font-medium" class:text-parchment={day.enabled} class:text-charcoal-500={!day.enabled}>
							{DAY_LABEL_CS[day.day]}
						</span>
						<div class="flex w-full items-center justify-end gap-2 sm:w-auto">
							<input
								type="time"
								bind:value={day.startTime}
								disabled={!day.enabled}
								class="w-[5.5rem] flex-1 rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-1.5 text-xs text-parchment disabled:opacity-40 sm:flex-none"
							/>
							<span class="text-charcoal-600">–</span>
							<input
								type="time"
								bind:value={day.endTime}
								disabled={!day.enabled}
								class="w-[5.5rem] flex-1 rounded-lg border border-charcoal-700 bg-charcoal-800 px-2 py-1.5 text-xs text-parchment disabled:opacity-40 sm:flex-none"
							/>
						</div>
					</li>
				{/each}
			</ul>

			{#if hoursSaveError}
				<p class="text-center text-xs text-brass-400">{hoursSaveError}</p>
			{/if}
			<button type="button" class="btn-brass w-full" onclick={saveHours} disabled={savingHours}>
				{#if savingHours}
					<Loader2 size={16} class="animate-spin" /> Ukládání…
				{:else if hoursJustSaved}
					<Check size={16} /> Uloženo
				{:else}
					Uložit dostupnost
				{/if}
			</button>
		{/if}
	</section>
</div>
