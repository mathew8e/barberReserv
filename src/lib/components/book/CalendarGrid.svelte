<script>
	import { ChevronLeft, ChevronRight } from 'lucide-svelte';

	let { selected = $bindable(null) } = $props();

	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const maxDate = new Date(today);
	maxDate.setDate(maxDate.getDate() + 45);

	let viewDate = $state(new Date(today.getFullYear(), today.getMonth(), 1));

	let monthLabel = $derived(viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
	let weeks = $derived(buildWeeks(viewDate));
	let atMinMonth = $derived(viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() === today.getMonth());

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

	function iso(d) {
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	}

	function isSelectable(d) {
		return d && d >= today && d <= maxDate;
	}

	function prevMonth() {
		if (atMinMonth) return;
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
	}

	function nextMonth() {
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
	}
</script>

<div class="panel p-4">
	<div class="mb-3 flex items-center justify-between">
		<button type="button" onclick={prevMonth} disabled={atMinMonth} class="rounded-full p-1.5 text-charcoal-400 disabled:opacity-30">
			<ChevronLeft size={18} />
		</button>
		<p class="text-sm font-medium text-parchment">{monthLabel}</p>
		<button type="button" onclick={nextMonth} class="rounded-full p-1.5 text-charcoal-400">
			<ChevronRight size={18} />
		</button>
	</div>

	<div class="grid grid-cols-7 gap-1 text-center text-[11px] text-charcoal-500">
		{#each ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as label}
			<span class="py-1">{label}</span>
		{/each}
	</div>

	<div class="grid grid-cols-7 gap-1">
		{#each weeks as week}
			{#each week as day}
				{#if day}
					{@const disabled = !isSelectable(day)}
					{@const isSelected = selected === iso(day)}
					<button
						type="button"
						{disabled}
						onclick={() => (selected = iso(day))}
						class="aspect-square rounded-lg text-sm transition"
						class:bg-brass-400={isSelected}
						class:text-charcoal-950={isSelected}
						class:font-semibold={isSelected}
						class:text-parchment={!isSelected && !disabled}
						class:text-charcoal-700={disabled}
						class:hover:bg-charcoal-800={!isSelected && !disabled}
					>
						{day.getDate()}
					</button>
				{:else}
					<span></span>
				{/if}
			{/each}
		{/each}
	</div>
</div>
