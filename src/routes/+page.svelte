<script>
    import { barberProfile } from "$lib/stores";
    import { CalendarDays } from "lucide-svelte";

    const HERO_IMAGE =
        "https://i.pinimg.com/1200x/07/76/c5/0776c516c69563473e7798e23001afd2.jpg";
</script>

<svelte:head>
    <title>{$barberProfile.shopName}</title>
</svelte:head>

<div class="min-h-screen bg-charcoal-950">
    <nav class="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span class="font-serif text-lg tracking-wide text-parchment"
            >{$barberProfile.shopName}</span
        >
        <a href="/book" class="btn-brass px-4 py-2 text-sm">Rezervace</a>
    </nav>

    <section class="relative overflow-hidden">
        <img
            src={HERO_IMAGE}
            alt=""
            class="absolute inset-0 h-full w-full object-cover"
        />
        <div
            class="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/75 to-charcoal-950/30"
        ></div>
        <div
            class="relative mx-auto flex max-w-3xl flex-col items-center gap-5 px-6 py-28 text-center sm:py-36"
        >
            <h1 class="font-serif text-4xl text-parchment sm:text-5xl">
                {$barberProfile.shopName}
            </h1>
            <p class="max-w-md text-sm text-parchment/80 sm:text-base">
                Tradiční řemeslné holičství s nádechem pouštního stylu. Váš
                holič {$barberProfile.barberName} vás čeká v srdci Plzně.
            </p>
            <a href="/book" class="btn-brass mt-2">
                <CalendarDays size={16} /> Rezervovat termín
            </a>
            <p class="text-xs text-parchment/60">{$barberProfile.address}</p>
        </div>
    </section>
</div>
