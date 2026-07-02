<script>
	import '../app.css';

	let { children } = $props();
</script>

<div class="min-h-screen bg-charcoal-950 text-parchment">
	{@render children()}
</div>
