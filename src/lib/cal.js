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

async function request(path, { method = 'GET', body, version = '2024-08-13' } = {}) {
	const res = await fetch(`${API_URL}${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${API_KEY}`,
			'cal-api-version': version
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
	const data = await request('/event-types');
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
		body: { lengthInMinutes }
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
	const data = await request(`/slots?${params}`);
	const daySlots = data.data?.[dateStr] ?? [];
	return daySlots.map((s) => ({ time: s.time ?? s.start, label: formatTime(s.time ?? s.start, timeZone) }));
}

function formatTime(iso, timeZone) {
	return new Date(iso).toLocaleTimeString('en-US', {
		hour: 'numeric',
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
	const data = await request(`/bookings?${params}`);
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

export async function getAvailabilitySchedule(scheduleId) {
	if (!isConfigured) return mockDelay(structuredClone(MOCK_SCHEDULE));
	const data = await request(`/schedules/${scheduleId}`);
	return data.data ?? data;
}

/** @param {number|string} scheduleId @param {Array<{day:string,enabled:boolean,startTime:string,endTime:string}>} availability */
export async function updateAvailabilitySchedule(scheduleId, availability) {
	if (!isConfigured) return mockDelay({ id: scheduleId, availability });

	const grouped = availability
		.filter((d) => d.enabled)
		.map((d) => ({ days: [d.day], startTime: d.startTime, endTime: d.endTime }));

	const data = await request(`/schedules/${scheduleId}`, {
		method: 'PATCH',
		body: { availability: grouped }
	});
	return data.data ?? data;
}
