<script>
	import { onMount } from 'svelte';
	import { getBookings, getEventTypes, cancelBooking, patchEventTypeDuration } from '$lib/cal';
	import { completedBookingIds, markBookingCompleted, barberProfile } from '$lib/stores';
	import { Check, X, Loader2, AlertTriangle } from 'lucide-svelte';

	let bookings = $state([]);
	let loading = $state(true);
	let error = $state(null);
	let eventTypeId = $state(null);
	let savingDuration = $state(false);
	let cancellingUid = $state(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const [b, types] = await Promise.all([getBookings(), getEventTypes()]);
			bookings = b.sort((a, c) => a.start.localeCompare(c.start));
			eventTypeId = types[0]?.id ?? null;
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

	async function setDuration(minutes) {
		if (!eventTypeId || minutes === $barberProfile.slotDurationMinutes) return;
		savingDuration = true;
		await patchEventTypeDuration(eventTypeId, minutes);
		barberProfile.update((p) => ({ ...p, slotDurationMinutes: minutes }));
		savingDuration = false;
	}

	function formatRange(start, end) {
		const opts = { hour: 'numeric', minute: '2-digit' };
		return `${new Date(start).toLocaleTimeString('en-US', opts)} – ${new Date(end).toLocaleTimeString('en-US', opts)}`;
	}

	function statusLabel(booking) {
		if ($completedBookingIds.has(booking.uid)) return 'completed';
		return booking.status;
	}
</script>

<div class="space-y-5">
	<div>
		<p class="font-serif text-2xl text-parchment">Today</p>
		<p class="text-sm text-charcoal-500">
			{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
		</p>
	</div>

	<div class="panel flex items-center justify-between px-4 py-3">
		<div>
			<p class="text-sm font-medium text-parchment">Slot duration</p>
			<p class="text-xs text-charcoal-500">Applies to your Haircut event type</p>
		</div>
		<div class="flex items-center gap-1 rounded-full border border-charcoal-700 bg-charcoal-800 p-1">
			{#each [30, 45] as minutes}
				<button
					type="button"
					onclick={() => setDuration(minutes)}
					disabled={savingDuration}
					class="rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
					class:bg-brass-400={$barberProfile.slotDurationMinutes === minutes}
					class:text-charcoal-950={$barberProfile.slotDurationMinutes === minutes}
					class:text-charcoal-400={$barberProfile.slotDurationMinutes !== minutes}
				>
					{minutes}m
				</button>
			{/each}
		</div>
	</div>

	{#if loading}
		<div class="flex justify-center py-16 text-charcoal-500">
			<Loader2 class="animate-spin" size={24} />
		</div>
	{:else if error}
		<div class="panel flex flex-col items-center gap-3 px-4 py-10 text-center">
			<AlertTriangle size={22} class="text-brass-400" />
			<p class="text-sm text-parchment">Couldn't load bookings</p>
			<p class="text-xs text-charcoal-500">{error}</p>
			<button type="button" class="btn-ghost mt-1" onclick={load}>Retry</button>
		</div>
	{:else if bookings.length === 0}
		<p class="py-16 text-center text-sm text-charcoal-500">No appointments today. Enjoy the downtime.</p>
	{:else}
		<ol class="space-y-3">
			{#each bookings as booking (booking.uid)}
				{@const status = statusLabel(booking)}
				<li class="panel flex items-stretch overflow-hidden">
					<div class="flex w-20 flex-none flex-col items-center justify-center border-r border-charcoal-700/60 bg-charcoal-800/60 py-3 text-center">
						<span class="text-xs font-semibold text-brass-300">{formatRange(booking.start, booking.end).split(' – ')[0]}</span>
					</div>
					<div class="flex flex-1 items-center justify-between gap-3 px-4 py-3">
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
								{status}
							</span>
						</div>
						{#if status === 'accepted'}
							<div class="flex flex-none items-center gap-2">
								<button
									type="button"
									aria-label="Mark completed"
									onclick={() => markBookingCompleted(booking.uid)}
									class="rounded-full bg-pine-700 p-2 text-parchment transition active:scale-90"
								>
									<Check size={16} />
								</button>
								<button
									type="button"
									aria-label="Cancel appointment"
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
