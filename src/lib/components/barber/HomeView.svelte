<script>
	import { onMount } from 'svelte';
	import { getBookings, cancelBooking } from '$lib/cal';
	import { completedBookingIds, markBookingCompleted } from '$lib/stores';
	import { Check, X, Loader2, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-svelte';

	const today = new Date();
	today.setHours(0, 0, 0, 0);

	function dateKey(d) {
		const date = typeof d === 'string' ? new Date(d) : d;
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	}

	let bookings = $state([]);
	let loading = $state(true);
	let error = $state(null);
	let cancellingUid = $state(null);

	let viewDate = $state(new Date(today.getFullYear(), today.getMonth(), 1));
	let selectedDate = $state(dateKey(today));

	let bookingDates = $derived(new Set(bookings.map((b) => dateKey(b.start))));
	let dayBookings = $derived(
		bookings.filter((b) => dateKey(b.start) === selectedDate).sort((a, c) => a.start.localeCompare(c.start))
	);
	let monthLabel = $derived(viewDate.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' }));
	let weeks = $derived(buildWeeks(viewDate));

	function buildWeeks(base) {
		const year = base.getFullYear();
		const month = base.getMonth();
		const startOffset = new Date(year, month, 1).getDay();
		const daysInMonth = new Date(year, month + 1, 0).getDate();

		const cells = Array(startOffset).fill(null);
		for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
		while (cells.length % 7 !== 0) cells.push(null);

		const result = [];
		for (let i = 0; i < cells.length; i += 7) result.push(cells.slice(i, i + 7));
		return result;
	}

	function prevMonth() {
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
	}

	function nextMonth() {
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
	}

	async function load() {
		loading = true;
		error = null;
		try {
			bookings = await getBookings({ status: 'upcoming,past,cancelled' });
		} catch (e) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	onMount(load);

	async function handleCancel(uid) {
		cancellingUid = uid;
		await cancelBooking(uid);
		bookings = bookings.map((b) => (b.uid === uid ? { ...b, status: 'cancelled' } : b));
		cancellingUid = null;
	}

	function formatRange(start, end) {
		const opts = { hour: '2-digit', minute: '2-digit' };
		return `${new Date(start).toLocaleTimeString('cs-CZ', opts)} – ${new Date(end).toLocaleTimeString('cs-CZ', opts)}`;
	}

	function statusLabel(booking) {
		if ($completedBookingIds.has(booking.uid)) return 'completed';
		return booking.status;
	}

	const STATUS_TEXT_CS = { accepted: 'potvrzeno', cancelled: 'zrušeno', completed: 'dokončeno' };

	function selectedDateLabel() {
		const [y, m, d] = selectedDate.split('-').map(Number);
		return new Date(y, m - 1, d).toLocaleDateString('cs-CZ', { weekday: 'long', month: 'long', day: 'numeric' });
	}
</script>

<div class="space-y-5">
	<div>
		<p class="font-serif text-2xl text-parchment">Domů</p>
		<p class="text-sm text-charcoal-500">Klepnutím na den zobrazíte rezervace</p>
	</div>

	<div class="panel p-4">
		<div class="mb-3 flex items-center justify-between">
			<button type="button" onclick={prevMonth} class="rounded-full p-1.5 text-charcoal-400">
				<ChevronLeft size={18} />
			</button>
			<p class="text-sm font-medium text-parchment">{monthLabel}</p>
			<button type="button" onclick={nextMonth} class="rounded-full p-1.5 text-charcoal-400">
				<ChevronRight size={18} />
			</button>
		</div>

		<div class="grid grid-cols-7 gap-1 text-center text-[11px] text-charcoal-500">
			{#each ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'] as label}
				<span class="py-1">{label}</span>
			{/each}
		</div>

		<div class="grid grid-cols-7 gap-1">
			{#each weeks as week}
				{#each week as day}
					{#if day}
						{@const key = dateKey(day)}
						{@const isSelected = selectedDate === key}
						{@const isToday = dateKey(today) === key}
						<button
							type="button"
							onclick={() => (selectedDate = key)}
							class="relative aspect-square rounded-lg text-sm transition"
							class:bg-brass-400={isSelected}
							class:text-charcoal-950={isSelected}
							class:font-semibold={isSelected}
							class:text-parchment={!isSelected}
							class:hover:bg-charcoal-800={!isSelected}
							class:ring-1={isToday && !isSelected}
							class:ring-charcoal-600={isToday && !isSelected}
						>
							{day.getDate()}
							{#if bookingDates.has(key)}
								<span
									class="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
									class:bg-charcoal-950={isSelected}
									class:bg-brass-400={!isSelected}
								></span>
							{/if}
						</button>
					{:else}
						<span></span>
					{/if}
				{/each}
			{/each}
		</div>
	</div>

	<div>
		<p class="font-serif text-lg text-parchment">{selectedDateLabel()}</p>
	</div>

	{#if loading}
		<div class="flex justify-center py-16 text-charcoal-500">
			<Loader2 class="animate-spin" size={24} />
		</div>
	{:else if error}
		<div class="panel flex flex-col items-center gap-3 px-4 py-10 text-center">
			<AlertTriangle size={22} class="text-brass-400" />
			<p class="text-sm text-parchment">Rezervace se nepodařilo načíst</p>
			<p class="text-xs text-charcoal-500">{error}</p>
			<button type="button" class="btn-ghost mt-1" onclick={load}>Zkusit znovu</button>
		</div>
	{:else if dayBookings.length === 0}
		<p class="py-16 text-center text-sm text-charcoal-500">Žádné rezervace tento den.</p>
	{:else}
		<ol class="space-y-3">
			{#each dayBookings as booking (booking.uid)}
				{@const status = statusLabel(booking)}
				<li class="panel flex items-stretch overflow-hidden">
					<div class="flex w-20 flex-none flex-col items-center justify-center border-r border-charcoal-700/60 bg-charcoal-800/60 py-3 text-center">
						<span class="text-xs font-semibold text-brass-300">{formatRange(booking.start, booking.end).split(' – ')[0]}</span>
					</div>
					<div class="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3">
						<div class="min-w-0">
							<p class="truncate text-sm font-medium text-parchment">{booking.attendeeName}</p>
							<p class="truncate text-xs text-charcoal-500">{booking.title}</p>
							<span
								class="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
								class:bg-pine-700={status === 'accepted'}
								class:text-parchment={status === 'accepted'}
								class:bg-charcoal-700={status === 'cancelled'}
								class:text-charcoal-400={status === 'cancelled'}
								class:bg-brass-500={status === 'completed'}
								class:text-charcoal-950={status === 'completed'}
							>
								{STATUS_TEXT_CS[status] ?? status}
							</span>
						</div>
						{#if status === 'accepted'}
							<div class="flex flex-none items-center gap-2">
								<button
									type="button"
									aria-label="Označit jako dokončené"
									onclick={() => markBookingCompleted(booking.uid)}
									class="rounded-full bg-pine-700 p-2 text-parchment transition active:scale-90"
								>
									<Check size={16} />
								</button>
								<button
									type="button"
									aria-label="Zrušit rezervaci"
									onclick={() => handleCancel(booking.uid)}
									disabled={cancellingUid === booking.uid}
									class="rounded-full bg-charcoal-700 p-2 text-parchment/80 transition active:scale-90 disabled:opacity-50"
								>
									{#if cancellingUid === booking.uid}
										<Loader2 size={16} class="animate-spin" />
									{:else}
										<X size={16} />
									{/if}
								</button>
							</div>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</div>
