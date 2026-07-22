<script>
	import { onMount } from 'svelte';
	import { getEventTypes, getSlots, createBooking } from '$lib/cal';
	import { createAccount, barberProfile } from '$lib/stores';
	import CalendarGrid from '$lib/components/book/CalendarGrid.svelte';
	import { Scissors, Sparkles, ChevronLeft, Loader2, Check, ShieldCheck, AlertTriangle } from 'lucide-svelte';

	const STEP_LABELS = ['Služba', 'Čas', 'Potvrzení'];
	const ICONS = { haircut: Scissors, 'beard-grooming': Sparkles, 'cut-beard-combo': Scissors };

	let step = $state(1);
	let services = $state([]);
	let servicesLoading = $state(true);
	let servicesError = $state(null);

	let selectedService = $state(null);
	let selectedDate = $state(null);
	let selectedSlot = $state(null);
	let slots = $state([]);
	let slotsLoading = $state(false);
	let slotsError = $state(null);

	let name = $state('');
	let email = $state('');
	let wantsAccount = $state(true);
	let submitting = $state(false);
	let submitError = $state(null);
	let confirmedBooking = $state(null);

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

	onMount(loadServices);

	function loadSlots() {
		if (!selectedService || !selectedDate) return;
		selectedSlot = null;
		slotsLoading = true;
		slotsError = null;
		getSlots({
			eventTypeId: selectedService.id,
			dateStr: selectedDate,
			durationMinutes: selectedService.lengthInMinutes
		})
			.then((s) => {
				slots = s;
			})
			.catch((e) => {
				slotsError = e.message;
			})
			.finally(() => {
				slotsLoading = false;
			});
	}

	$effect(loadSlots);

	function pickService(service) {
		selectedService = service;
		selectedDate = null;
		step = 2;
	}

	function goToConfirm() {
		if (!selectedSlot) return;
		step = 3;
	}

	async function submitBooking() {
		if (!name || !email || !selectedSlot) return;
		submitting = true;
		submitError = null;
		try {
			const booking = await createBooking({
				eventTypeId: selectedService.id,
				start: selectedSlot.time,
				name,
				email
			});
			if (wantsAccount) createAccount({ name, email });
			confirmedBooking = booking;
			step = 4;
		} catch (e) {
			submitError = e.message;
		} finally {
			submitting = false;
		}
	}

	function startOver() {
		step = 1;
		selectedService = null;
		selectedDate = null;
		selectedSlot = null;
		name = '';
		email = '';
		confirmedBooking = null;
	}

	function formatDate(iso) {
		if (!iso) return '';
		const [y, m, d] = iso.split('-').map(Number);
		return new Date(y, m - 1, d).toLocaleDateString('cs-CZ', { weekday: 'long', month: 'long', day: 'numeric' });
	}
</script>

<svelte:head>
	<title>Rezervace termínu — {$barberProfile.shopName}</title>
	<link rel="manifest" href="/manifest-book.webmanifest" />
	<meta name="apple-mobile-web-app-title" content={$barberProfile.shopName} />
</svelte:head>

<div class="mx-auto min-h-screen max-w-lg px-5 pb-16 pt-10">
	<header class="mb-8 text-center">
		<p class="font-serif text-3xl text-parchment">{$barberProfile.shopName}</p>
		<p class="mt-1 text-sm text-charcoal-500">{$barberProfile.address}</p>
	</header>

	{#if step < 4}
		<ol class="mb-8 flex items-center justify-center gap-2">
			{#each STEP_LABELS as label, i}
				{@const n = i + 1}
				<li class="flex items-center gap-2">
					<span
						class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition"
						class:bg-brass-400={step >= n}
						class:text-charcoal-950={step >= n}
						class:bg-charcoal-800={step < n}
						class:text-charcoal-500={step < n}
					>
						{#if step > n}<Check size={14} />{:else}{n}{/if}
					</span>
					<span class="hidden text-xs text-charcoal-500 sm:inline" class:text-parchment={step === n}>{label}</span>
					{#if n < STEP_LABELS.length}<span class="h-px w-6 bg-charcoal-700"></span>{/if}
				</li>
			{/each}
		</ol>
	{/if}

	{#if step > 1 && step < 4}
		<button type="button" class="mb-4 flex items-center gap-1 text-sm text-charcoal-400" onclick={() => (step -= 1)}>
			<ChevronLeft size={16} /> Zpět
		</button>
	{/if}

	{#if step === 1}
		<div class="space-y-3">
			{#if servicesLoading}
				<div class="flex justify-center py-16 text-charcoal-500"><Loader2 class="animate-spin" size={24} /></div>
			{:else if servicesError}
				<div class="panel flex flex-col items-center gap-3 px-4 py-10 text-center">
					<AlertTriangle size={22} class="text-brass-400" />
					<p class="text-sm text-parchment">Služby se nepodařilo načíst</p>
					<p class="text-xs text-charcoal-500">{servicesError}</p>
					<button type="button" class="btn-ghost mt-1" onclick={loadServices}>Zkusit znovu</button>
				</div>
			{:else}
				{#each services as service (service.id)}
					{@const Icon = ICONS[service.slug] ?? Scissors}
					<button
						type="button"
						onclick={() => pickService(service)}
						class="panel flex w-full items-center gap-4 px-4 py-4 text-left transition active:scale-[0.99]"
					>
						<span class="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-pine-800 text-brass-300">
							<Icon size={20} />
						</span>
						<span class="min-w-0 flex-1">
							<span class="block text-sm font-medium text-parchment">{service.title}</span>
							<span class="block text-xs text-charcoal-500">{service.description}</span>
						</span>
						<span class="flex-none text-xs font-semibold text-brass-300">{service.lengthInMinutes} min</span>
					</button>
				{/each}
			{/if}
		</div>
	{:else if step === 2}
		<div class="space-y-5">
			<p class="text-sm text-charcoal-500">
				Rezervace <span class="text-parchment">{selectedService.title}</span> · {selectedService.lengthInMinutes} min
			</p>

			<CalendarGrid bind:selected={selectedDate} />

			{#if selectedDate}
				<div>
					<p class="mb-2 text-sm font-medium text-parchment">{formatDate(selectedDate)}</p>
					{#if slotsLoading}
						<div class="flex justify-center py-8 text-charcoal-500"><Loader2 class="animate-spin" size={20} /></div>
					{:else if slotsError}
						<div class="panel flex flex-col items-center gap-3 px-4 py-8 text-center">
							<AlertTriangle size={22} class="text-brass-400" />
							<p class="text-sm text-parchment">Časy se nepodařilo načíst</p>
							<p class="text-xs text-charcoal-500">{slotsError}</p>
							<button type="button" class="btn-ghost mt-1" onclick={loadSlots}>Zkusit znovu</button>
						</div>
					{:else if slots.length === 0}
						<p class="py-6 text-center text-sm text-charcoal-500">Tento den nejsou volné termíny — zkuste jiné datum.</p>
					{:else}
						<div class="grid grid-cols-3 gap-2">
							{#each slots as slot (slot.time)}
								<button
									type="button"
									onclick={() => (selectedSlot = slot)}
									class="rounded-lg border px-3 py-2.5 text-sm font-medium transition"
									class:border-brass-400={selectedSlot?.time === slot.time}
									class:bg-brass-400={selectedSlot?.time === slot.time}
									class:text-charcoal-950={selectedSlot?.time === slot.time}
									class:border-charcoal-700={selectedSlot?.time !== slot.time}
									class:text-parchment={selectedSlot?.time !== slot.time}
								>
									{slot.label}
								</button>
							{/each}
						</div>
					{/if}
				</div>

				<button type="button" class="btn-brass w-full" disabled={!selectedSlot} onclick={goToConfirm}>
					Pokračovat
				</button>
			{/if}
		</div>
	{:else if step === 3}
		<form class="space-y-5" onsubmit={(e) => (e.preventDefault(), submitBooking())}>
			<div class="panel space-y-1 px-4 py-3 text-sm">
				<p class="text-parchment">{selectedService.title}</p>
				<p class="text-charcoal-500">{formatDate(selectedDate)} v {selectedSlot?.label}</p>
			</div>

			<div class="space-y-3">
				<label class="block">
					<span class="mb-1 block text-xs text-charcoal-500">Celé jméno</span>
					<input
						type="text"
						required
						bind:value={name}
						placeholder="Jan Novák"
						class="w-full rounded-lg border border-charcoal-700 bg-charcoal-800 px-3 py-2.5 text-sm text-parchment placeholder:text-charcoal-600 focus:border-brass-400 focus:outline-none"
					/>
				</label>
				<label class="block">
					<span class="mb-1 block text-xs text-charcoal-500">E-mail</span>
					<input
						type="email"
						required
						bind:value={email}
						placeholder="jan@example.com"
						class="w-full rounded-lg border border-charcoal-700 bg-charcoal-800 px-3 py-2.5 text-sm text-parchment placeholder:text-charcoal-600 focus:border-brass-400 focus:outline-none"
					/>
				</label>
			</div>

			<label class="panel flex items-start gap-3 px-4 py-3 text-sm">
				<input type="checkbox" bind:checked={wantsAccount} class="mt-0.5 h-4 w-4 accent-brass-400" />
				<span>
					<span class="block text-parchment">Vytvořit účet a sbírat věrnostní razítka</span>
					<span class="block text-xs text-charcoal-500">Sledujte své návštěvy a získejte stříhání zdarma každé 9. stříhání.</span>
				</span>
			</label>

			{#if submitError}
				<p class="text-center text-xs text-brass-400">{submitError}</p>
			{/if}
			<button type="submit" class="btn-brass w-full" disabled={submitting}>
				{#if submitting}
					<Loader2 size={16} class="animate-spin" /> Rezervuji…
				{:else}
					Potvrdit rezervaci
				{/if}
			</button>
		</form>
	{:else if step === 4}
		<div class="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
			<span class="flex h-14 w-14 items-center justify-center rounded-full bg-pine-700 text-parchment">
				<Check size={26} />
			</span>
			<p class="font-serif text-xl text-parchment">Máte rezervováno!</p>
			<p class="text-sm text-charcoal-500">
				{selectedService.title} · {formatDate(selectedDate)} v {selectedSlot?.label}
			</p>
			{#if wantsAccount}
				<p class="flex items-center gap-1.5 text-xs text-brass-300"><ShieldCheck size={14} /> Věrnostní účet vytvořen pro {email}</p>
			{/if}
			<button type="button" class="btn-ghost mt-4" onclick={startOver}>Rezervovat další termín</button>
		</div>
	{/if}
</div>
