<script>
	import { customerList, addStamp, redeemReward, STAMPS_FOR_REWARD } from '$lib/stores';
	import { ChevronRight, X, Scissors, Gift } from 'lucide-svelte';

	let selectedId = $state(null);
	let selectedCustomer = $derived($customerList.find((c) => c.id === selectedId) ?? null);

	function relativeVisit(dateStr) {
		if (!dateStr) return 'New customer';
		const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
		if (days <= 0) return 'Visited today';
		if (days === 1) return 'Visited yesterday';
		return `Visited ${days}d ago`;
	}
</script>

<div class="space-y-5">
	<div>
		<p class="font-serif text-2xl text-parchment">Customers</p>
		<p class="text-sm text-charcoal-500">{$customerList.length} in your loyalty book</p>
	</div>

	<ul class="panel divide-y divide-charcoal-700/60">
		{#each $customerList as customer (customer.id)}
			<li>
				<button
					type="button"
					onclick={() => (selectedId = customer.id)}
					class="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-charcoal-800/60"
				>
					<span
						class="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gradient-to-br from-wood-500 to-wood-900 text-sm font-semibold text-parchment"
					>
						{customer.avatar}
					</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate text-sm font-medium text-parchment">{customer.name}</span>
						<span class="block truncate text-xs text-charcoal-500">{relativeVisit(customer.lastVisit)}</span>
					</span>
					<span class="flex flex-none items-center gap-1 text-xs font-semibold text-brass-300">
						<Scissors size={12} />
						{customer.stamps}/{STAMPS_FOR_REWARD}
					</span>
					<ChevronRight size={18} class="flex-none text-charcoal-600" />
				</button>
			</li>
		{/each}
	</ul>
</div>

{#if selectedCustomer}
	<div
		class="fixed inset-0 z-30 flex items-end justify-center bg-charcoal-950/70 backdrop-blur-sm"
		role="button"
		tabindex="-1"
		onclick={() => (selectedId = null)}
		onkeydown={(e) => e.key === 'Escape' && (selectedId = null)}
	>
		<div
			role="dialog"
			aria-modal="true"
			tabindex="-1"
			class="w-full max-w-md rounded-t-xl2 border-t border-charcoal-700 bg-charcoal-900 p-5 pb-8 shadow-2xl"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<div class="mb-4 flex items-center justify-between">
				<div>
					<p class="font-serif text-xl text-parchment">{selectedCustomer.name}</p>
					<p class="text-xs text-charcoal-500">{selectedCustomer.email}</p>
				</div>
				<button type="button" onclick={() => (selectedId = null)} class="rounded-full bg-charcoal-800 p-2 text-charcoal-400">
					<X size={16} />
				</button>
			</div>

			<div class="rounded-xl2 border border-wood-500/40 bg-gradient-to-br from-wood-900 to-charcoal-900 p-5 shadow-felt">
				<div class="mb-4 flex items-center justify-between">
					<p class="font-serif text-lg text-brass-300">Punch Card</p>
					<p class="text-xs text-parchment/70">9th haircut free</p>
				</div>
				<div class="grid grid-cols-4 gap-3">
					{#each Array(STAMPS_FOR_REWARD) as _, i}
						<div
							class="flex aspect-square items-center justify-center rounded-full border transition"
							class:border-brass-400={i < selectedCustomer.stamps}
							class:bg-brass-400={i < selectedCustomer.stamps}
							class:border-dashed={i >= selectedCustomer.stamps}
							class:border-charcoal-600={i >= selectedCustomer.stamps}
						>
							{#if i < selectedCustomer.stamps}
								<Scissors size={16} class="text-charcoal-950" />
							{:else}
								<span class="text-xs text-charcoal-600">{i + 1}</span>
							{/if}
						</div>
					{/each}
				</div>

				{#if selectedCustomer.rewardsEarned > 0}
					<div class="mt-4 flex items-center justify-between rounded-xl bg-brass-400/10 px-3 py-2 text-sm text-brass-300">
						<span class="flex items-center gap-2"><Gift size={16} /> {selectedCustomer.rewardsEarned} free haircut{selectedCustomer.rewardsEarned > 1 ? 's' : ''} earned</span>
						<button type="button" class="text-xs font-semibold underline" onclick={() => redeemReward(selectedCustomer.id)}>Redeem</button>
					</div>
				{/if}
			</div>

			<button type="button" class="btn-brass mt-5 w-full" onclick={() => addStamp(selectedCustomer.id)}>
				<Scissors size={16} /> +1 Add Stamp
			</button>
		</div>
	</div>
{/if}
