/**
 * Mock data layer standing in for a real database (e.g. Supabase) until the
 * loyalty program and customer accounts get a proper backend. Everything
 * here is plain Svelte stores so both the barber app and the public booking
 * site can read/write the same in-memory "table" during the PoC.
 */
import { writable, derived, get } from 'svelte/store';

export const STAMPS_FOR_REWARD = 8;

function initials(name) {
	return name
		.split(' ')
		.map((p) => p[0])
		.join('')
		.slice(0, 2)
		.toUpperCase();
}

const seedCustomers = [
	{ id: 'cust-1', name: 'Alex Rivera', email: 'alex@example.com', phone: '(555) 011-2323', stamps: 6, rewardsEarned: 1, joinedAt: '2025-11-02', lastVisit: '2026-06-20' },
	{ id: 'cust-2', name: 'Jordan Lee', email: 'jordan@example.com', phone: '(555) 044-9981', stamps: 3, rewardsEarned: 0, joinedAt: '2026-01-14', lastVisit: '2026-06-25' },
	{ id: 'cust-3', name: 'Sam Chen', email: 'sam@example.com', phone: '(555) 087-4420', stamps: 8, rewardsEarned: 0, joinedAt: '2025-08-30', lastVisit: '2026-06-29' },
	{ id: 'cust-4', name: 'Priya Nair', email: 'priya@example.com', phone: '(555) 019-6650', stamps: 1, rewardsEarned: 2, joinedAt: '2025-05-19', lastVisit: '2026-05-11' },
	{ id: 'cust-5', name: 'Marcus Webb', email: 'marcus@example.com', phone: '(555) 073-1102', stamps: 0, rewardsEarned: 0, joinedAt: '2026-06-30', lastVisit: null }
];

export const customers = writable(seedCustomers.map((c) => ({ ...c, avatar: initials(c.name) })));

export const customerList = derived(customers, ($customers) =>
	[...$customers].sort((a, b) => (b.lastVisit ?? '').localeCompare(a.lastVisit ?? ''))
);

/** Add a stamp for a customer; auto-redeems a free haircut at STAMPS_FOR_REWARD. */
export function addStamp(customerId) {
	customers.update(($customers) =>
		$customers.map((c) => {
			if (c.id !== customerId) return c;
			const stamps = c.stamps + 1;
			if (stamps >= STAMPS_FOR_REWARD) {
				return { ...c, stamps: 0, rewardsEarned: c.rewardsEarned + 1, lastVisit: todayISO() };
			}
			return { ...c, stamps, lastVisit: todayISO() };
		})
	);
}

export function redeemReward(customerId) {
	customers.update(($customers) =>
		$customers.map((c) =>
			c.id === customerId && c.rewardsEarned > 0 ? { ...c, rewardsEarned: c.rewardsEarned - 1 } : c
		)
	);
}

export function findCustomerByEmail(email) {
	return get(customers).find((c) => c.email.toLowerCase() === email.toLowerCase());
}

/** Creates a customer record if one doesn't exist yet for this email. */
export function upsertCustomer({ name, email, phone = '' }) {
	const existing = findCustomerByEmail(email);
	if (existing) return existing;

	const record = {
		id: `cust-${crypto.randomUUID()}`,
		name,
		email,
		phone,
		avatar: initials(name),
		stamps: 0,
		rewardsEarned: 0,
		joinedAt: todayISO(),
		lastVisit: null
	};
	customers.update(($customers) => [...$customers, record]);
	return record;
}

function todayISO() {
	return new Date().toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Mock auth for the public booking site's "create account to earn stamps"
// ---------------------------------------------------------------------------

export const currentUser = writable(null);

export function createAccount({ name, email }) {
	const customer = upsertCustomer({ name, email });
	currentUser.set(customer);
	return customer;
}

export function signOut() {
	currentUser.set(null);
}

// ---------------------------------------------------------------------------
// Barber-facing settings that aren't (yet) modeled by Cal.com
// ---------------------------------------------------------------------------

export const barberProfile = writable({
	shopName: "Marcus' Barbershop",
	barberName: 'Marcus Webb',
	address: '118 Elm Street, Riverside',
	slotDurationMinutes: 30
});

/** Locally-tracked completion state for today's bookings (Cal.com has no "completed" status). */
export const completedBookingIds = writable(new Set());

export function markBookingCompleted(uid) {
	completedBookingIds.update(($ids) => new Set($ids).add(uid));
}
