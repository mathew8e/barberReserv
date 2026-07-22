/**
 * Thin wrapper around the Cal.com v2 API.
 *
 * Every export here degrades to deterministic mock data whenever
 * VITE_CALCOM_API_KEY isn't set, so the UI is fully clickable before any
 * Cal.com account is wired up. Swap in real credentials via `.env` (see
 * `.env.example`) and nothing else in the app needs to change.
 */

const API_URL = import.meta.env.VITE_CALCOM_API_URL || 'https://api.cal.com/v2';
const API_KEY = import.meta.env.VITE_CALCOM_API_KEY || '';

export const isConfigured = Boolean(API_KEY);

const MOCK_LATENCY = 380;

/** @template T @param {T} value @returns {Promise<T>} */
function mockDelay(value) {
	return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_LATENCY));
}

/**
 * Cal.com v2 pins a distinct `cal-api-version` per resource — sending the
 * wrong one for a given endpoint gets rejected outright. Values below are
 * per Cal.com's v2 API reference (one per resource family).
 */
const API_VERSIONS = {
	'event-types': '2024-06-14',
	slots: '2024-09-04',
	bookings: '2024-08-13',
	schedules: '2024-06-11'
};

async function request(path, { method = 'GET', body, resource } = {}) {
	const res = await fetch(`${API_URL}${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${API_KEY}`,
			'cal-api-version': API_VERSIONS[resource]
		},
		body: body ? JSON.stringify(body) : undefined
	});

	if (!res.ok) {
		const detail = await res.text().catch(() => '');
		throw new Error(`Cal.com API ${method} ${path} failed (${res.status}): ${detail}`);
	}

	return res.json();
}

// ---------------------------------------------------------------------------
// Event types (services)
// ---------------------------------------------------------------------------

const MOCK_EVENT_TYPES = [
	{ id: 1, title: 'Haircut', slug: 'haircut', lengthInMinutes: 30, description: 'Classic cut & style.' },
	{ id: 2, title: 'Beard Grooming', slug: 'beard-grooming', lengthInMinutes: 15, description: 'Line-up, trim & hot towel.' },
	{ id: 3, title: 'Cut + Beard Combo', slug: 'cut-beard-combo', lengthInMinutes: 45, description: 'The full refresh.' }
];

export async function getEventTypes() {
	if (!isConfigured) return mockDelay(structuredClone(MOCK_EVENT_TYPES));
	const data = await request('/event-types', { resource: 'event-types' });
	return data.data ?? data.eventTypes ?? [];
}

/** Change a service's slot duration (e.g. 30 -> 45 min). */
export async function patchEventTypeDuration(eventTypeId, lengthInMinutes) {
	if (!isConfigured) {
		const match = MOCK_EVENT_TYPES.find((e) => e.id === eventTypeId);
		if (match) match.lengthInMinutes = lengthInMinutes;
		return mockDelay({ id: eventTypeId, lengthInMinutes });
	}
	const data = await request(`/event-types/${eventTypeId}`, {
		method: 'PATCH',
		resource: 'event-types',
		body: { lengthInMinutes }
	});
	return data.data ?? data;
}

function slugify(title) {
	return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Create a new service (Cal.com event type) with a name and length in minutes. */
export async function createEventType({ title, lengthInMinutes }) {
	const slug = slugify(title);
	if (!isConfigured) {
		const created = { id: Date.now(), title, slug, lengthInMinutes, description: '' };
		MOCK_EVENT_TYPES.push(created);
		return mockDelay(created);
	}
	const data = await request('/event-types', {
		method: 'POST',
		resource: 'event-types',
		body: { title, slug, lengthInMinutes }
	});
	return data.data ?? data;
}

// ---------------------------------------------------------------------------
// Slots
// ---------------------------------------------------------------------------

const WORKDAY = { startHour: 9, endHour: 17 };
const MOCK_TAKEN_TIMES = new Set(['11:00', '14:30']);

function generateMockSlots(dateStr, durationMinutes) {
	const [year, month, day] = dateStr.split('-').map(Number);
	const slots = [];
	const cursor = new Date(year, month - 1, day, WORKDAY.startHour, 0, 0, 0);
	const end = new Date(year, month - 1, day, WORKDAY.endHour, 0, 0, 0);
	const now = new Date();

	while (cursor.getTime() + durationMinutes * 60_000 <= end.getTime()) {
		const hh = String(cursor.getHours()).padStart(2, '0');
		const mm = String(cursor.getMinutes()).padStart(2, '0');
		const label = `${hh}:${mm}`;
		if (cursor > now && !MOCK_TAKEN_TIMES.has(label)) {
			slots.push({ time: new Date(cursor).toISOString(), label });
		}
		cursor.setMinutes(cursor.getMinutes() + durationMinutes);
	}
	return slots;
}

/**
 * @param {{ eventTypeId: number, dateStr: string, durationMinutes?: number, timeZone?: string }} opts
 * dateStr must be `YYYY-MM-DD`.
 */
export async function getSlots({ eventTypeId, dateStr, durationMinutes = 30, timeZone = 'UTC' }) {
	if (!isConfigured) return mockDelay(generateMockSlots(dateStr, durationMinutes));

	const startTime = `${dateStr}T00:00:00.000Z`;
	const endTime = `${dateStr}T23:59:59.999Z`;
	const params = new URLSearchParams({
		eventTypeId: String(eventTypeId),
		start: startTime,
		end: endTime,
		timeZone
	});
	const data = await request(`/slots?${params}`, { resource: 'slots' });
	const daySlots = data.data?.slots?.[dateStr] ?? data.data?.[dateStr] ?? [];
	return daySlots.map((s) => ({ time: s.time ?? s.start, label: formatTime(s.time ?? s.start, timeZone) }));
}

function formatTime(iso, timeZone) {
	return new Date(iso).toLocaleTimeString('cs-CZ', {
		hour: '2-digit',
		minute: '2-digit',
		timeZone
	});
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

const MOCK_BOOKINGS = [
	{
		uid: 'mock-bk-1',
		title: 'Haircut with Alex Rivera',
		status: 'accepted',
		start: todayAt(9, 30),
		end: todayAt(10, 0),
		attendeeName: 'Alex Rivera',
		attendeeEmail: 'alex@example.com'
	},
	{
		uid: 'mock-bk-2',
		title: 'Cut + Beard Combo with Jordan Lee',
		status: 'accepted',
		start: todayAt(11, 30),
		end: todayAt(12, 15),
		attendeeName: 'Jordan Lee',
		attendeeEmail: 'jordan@example.com'
	},
	{
		uid: 'mock-bk-3',
		title: 'Beard Grooming with Sam Chen',
		status: 'accepted',
		start: todayAt(15, 0),
		end: todayAt(15, 15),
		attendeeName: 'Sam Chen',
		attendeeEmail: 'sam@example.com'
	}
];

function todayAt(hour, minute) {
	const d = new Date();
	d.setHours(hour, minute, 0, 0);
	return d.toISOString();
}

export async function getBookings({ status = 'upcoming' } = {}) {
	if (!isConfigured) return mockDelay(structuredClone(MOCK_BOOKINGS));
	const params = new URLSearchParams({ status });
	const data = await request(`/bookings?${params}`, { resource: 'bookings' });
	return (data.data ?? []).map((b) => ({
		uid: b.uid,
		title: b.title,
		status: b.status,
		start: b.start,
		end: b.end,
		attendeeName: b.attendees?.[0]?.name ?? 'Guest',
		attendeeEmail: b.attendees?.[0]?.email ?? ''
	}));
}

/** @param {{ eventTypeId: number, start: string, name: string, email: string, timeZone?: string, notes?: string }} opts */
export async function createBooking({ eventTypeId, start, name, email, timeZone = 'UTC', notes = '' }) {
	if (!isConfigured) {
		return mockDelay({
			uid: `mock-bk-${Date.now()}`,
			status: 'accepted',
			start,
			attendeeName: name,
			attendeeEmail: email
		});
	}
	const data = await request('/bookings', {
		method: 'POST',
		resource: 'bookings',
		body: {
			start,
			eventTypeId,
			attendee: { name, email, timeZone },
			bookingFieldsResponses: notes ? { notes } : undefined
		}
	});
	return data.data ?? data;
}

export async function cancelBooking(uid, reason = 'Cancelled by barber') {
	if (!isConfigured) return mockDelay({ uid, status: 'cancelled' });
	const data = await request(`/bookings/${uid}/cancel`, {
		method: 'POST',
		resource: 'bookings',
		body: { cancellationReason: reason }
	});
	return data.data ?? data;
}

// ---------------------------------------------------------------------------
// Availability schedules
// ---------------------------------------------------------------------------

const MOCK_SCHEDULE = {
	id: 1,
	name: 'Working Hours',
	availability: [
		{ day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
		{ day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
		{ day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
		{ day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
		{ day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' },
		{ day: 'Saturday', enabled: false, startTime: '10:00', endTime: '14:00' },
		{ day: 'Sunday', enabled: false, startTime: '10:00', endTime: '14:00' }
	]
};

const CANONICAL_DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export async function getAvailabilitySchedule(scheduleId) {
	if (!isConfigured) return mockDelay(structuredClone(MOCK_SCHEDULE));

	const data = await request(`/schedules/${scheduleId}`, { resource: 'schedules' });
	const schedule = data.data ?? data;

	// The API groups consecutive days that share the same hours, e.g.
	// [{ days: ['Monday','Tuesday'], startTime: '09:00', endTime: '17:00' }].
	// The UI wants one row per day, so expand that back out.
	const byDay = new Map();
	for (const group of schedule.availability ?? []) {
		for (const day of group.days) {
			byDay.set(day, { startTime: group.startTime, endTime: group.endTime });
		}
	}

	const availability = CANONICAL_DAY_ORDER.map((day) => ({
		day,
		enabled: byDay.has(day),
		startTime: byDay.get(day)?.startTime ?? '09:00',
		endTime: byDay.get(day)?.endTime ?? '17:00'
	}));

	return { ...schedule, availability };
}

/** @param {number|string} scheduleId @param {Array<{day:string,enabled:boolean,startTime:string,endTime:string}>} availability */
export async function updateAvailabilitySchedule(scheduleId, availability) {
	if (!isConfigured) return mockDelay({ id: scheduleId, availability });

	// The API expects day names (Monday..Sunday) in the days array on write,
	// same as what GET returns on read — no numeric conversion needed.
	const grouped = availability
		.filter((d) => d.enabled)
		.map((d) => ({ days: [d.day], startTime: d.startTime, endTime: d.endTime }));

	const data = await request(`/schedules/${scheduleId}`, {
		method: 'PATCH',
		resource: 'schedules',
		body: { availability: grouped }
	});
	return data.data ?? data;
}
