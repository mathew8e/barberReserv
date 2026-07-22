<script>
	import BottomNav from '$lib/components/barber/BottomNav.svelte';
	import BookingsView from '$lib/components/barber/BookingsView.svelte';
	import CustomersView from '$lib/components/barber/CustomersView.svelte';
	import AvailabilityView from '$lib/components/barber/AvailabilityView.svelte';
	import ProfileView from '$lib/components/barber/ProfileView.svelte';

	let active = $state('bookings');

	const views = {
		bookings: BookingsView,
		customers: CustomersView,
		availability: AvailabilityView,
		profile: ProfileView
	};

	let ActiveView = $derived(views[active]);
</script>

<svelte:head>
	<title>Barber Dashboard</title>
	<link rel="manifest" href="/manifest-barber.webmanifest" />
	<meta name="apple-mobile-web-app-title" content="BarberReserv" />
</svelte:head>

<div class="mx-auto flex min-h-screen max-w-md flex-col bg-charcoal-950">
	<header
		class="sticky top-0 z-10 flex items-center justify-between border-b border-charcoal-800 bg-charcoal-950/90 px-4 py-3 backdrop-blur"
		style="padding-top: max(0.75rem, env(safe-area-inset-top))"
	>
		<span class="font-serif text-sm tracking-wide text-brass-300">BarberReserv</span>
		<span class="h-1.5 w-1.5 rounded-full bg-pine-500"></span>
	</header>

	<main class="no-scrollbar flex-1 overflow-y-auto px-4 pb-28 pt-4">
		<ActiveView />
	</main>

	<BottomNav bind:active />
</div>
