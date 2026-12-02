import { createSupabaseClient } from "@/lib/supabase";
import { sortedAttachments, type Attachment } from "@/lib/files";
import { parseLabels } from "@/lib/labels";
import { isMissingSlugColumn, isUuid } from "@/lib/slug";

export type EventImage = {
  id: string;
  url: string;
  sort_order: number | null;
};

export type EventRow = {
  id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string | null;
  venue_id: string | null;
  location_text: string | null;
  address?: string | null;
  region: string | null;
  lat?: number | null;
  lng?: number | null;
  genre: string[];
  medium: string | null;
  circle_id?: string | null;
  time_text?: string | null;
  schedule_note?: string | null;
  holiday_text?: string | null;
  fee_text?: string | null;
  fee_note?: string | null;
  organizer?: string | null;
  support_text?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  website_url?: string | null;
  parking_text?: string | null;
  is_year_round?: boolean | null;
  year_round_text?: string | null;
  created_by?: string | null;
  created_at?: string | null;
  slug?: string | null;
  view_count?: number | null;
};

export function isYearRoundEvent(event: { is_year_round?: boolean | null }) {
  return Boolean(event.is_year_round);
}

export function isMissingYearRoundColumn(message: string) {
  return /is_year_round|year_round_text/i.test(message);
}

export function withoutYearRound<T extends {
  is_year_round?: boolean | null;
  year_round_text?: string | null;
}>(payload: T) {
  const { is_year_round: _flag, year_round_text: _text, ...rest } = payload;
  return rest;
}

export type EventWithPlace = EventRow & {
  placeLabel: string | null;
  venueName: string | null;
  venueLinked: boolean;
  organizerLabel: string | null;
  circleLinked: boolean;
  pinLat: number | null;
  pinLng: number | null;
  pinAddress: string | null;
  venueSlug: string | null;
  circleSlug: string | null;
  images: EventImage[];
  files: Attachment[];
};

type VenuePlace = {
  name: string;
  region: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  slug: string | null;
};

function pinFields(event: EventRow, venue?: VenuePlace) {
  if (event.venue_id && venue) {
    return {
      pinLat: venue.lat,
      pinLng: venue.lng,
      pinAddress: venue.address,
    };
  }
  return {
    pinLat: event.lat ?? null,
    pinLng: event.lng ?? null,
    pinAddress: event.address?.trim() || null,
  };
}

function sortedImages(images: EventImage[] | null) {
  return [...(images ?? [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}

function resolvePlace(
  event: Pick<EventRow, "venue_id" | "location_text">,
  venueName?: string | null,
) {
  const room = event.location_text?.trim() || null;
  if (event.venue_id && venueName) {
    return {
      placeLabel: room ? `${venueName} ${room}` : venueName,
      venueName,
      venueLinked: true,
    };
  }
  return { placeLabel: room, venueName: null, venueLinked: false };
}

function resolveOrganizer(
  event: Pick<EventRow, "circle_id" | "organizer">,
  circleName?: string | null,
) {
  if (event.circle_id && circleName) {
    return { organizerLabel: circleName, circleLinked: true };
  }
  return {
    organizerLabel: event.organizer?.trim() || null,
    circleLinked: false,
  };
}

async function venuesById(ids: string[]) {
  if (ids.length === 0) return {} as Record<string, VenuePlace>;

  const supabase = createSupabaseClient();
  const withSlug = await supabase
    .from("venues")
    .select("id, slug, name, region, address, lat, lng")
    .in("id", ids);
  const full =
    withSlug.error && isMissingSlugColumn(withSlug.error.message)
      ? await supabase.from("venues").select("id, name, region, address, lat, lng").in("id", ids)
      : withSlug;

  if (!full.error) {
    return Object.fromEntries(
      (full.data ?? []).map((venue) => [
        venue.id,
        {
          name: venue.name,
          region: venue.region,
          address: venue.address,
          lat: venue.lat,
          lng: venue.lng,
          slug: (venue as { slug?: string | null }).slug ?? null,
        } satisfies VenuePlace,
      ]),
    );
  }

  const addressOnly = await supabase
    .from("venues")
    .select("id, name, region, address")
    .in("id", ids);
  if (!addressOnly.error) {
    return Object.fromEntries(
      (addressOnly.data ?? []).map((venue) => [
        venue.id,
        {
          name: venue.name,
          region: venue.region,
          address: venue.address,
          lat: null,
          lng: null,
          slug: null,
        } satisfies VenuePlace,
      ]),
    );
  }

  const basic = await supabase.from("venues").select("id, name, region").in("id", ids);
  return Object.fromEntries(
    (basic.data ?? []).map((venue) => [
      venue.id,
      {
        name: venue.name,
        region: venue.region,
        address: null,
        lat: null,
        lng: null,
        slug: null,
      } satisfies VenuePlace,
    ]),
  );
}

async function circlesById(ids: string[]) {
  if (ids.length === 0) return {} as Record<string, { name: string; slug: string | null }>;

  const supabase = createSupabaseClient();
  const withSlug = await supabase.from("circles").select("id, slug, name").in("id", ids);
  const result =
    withSlug.error && isMissingSlugColumn(withSlug.error.message)
      ? await supabase.from("circles").select("id, name").in("id", ids)
      : withSlug;
  const { data } = result;

  return Object.fromEntries(
    (data ?? []).map((circle) => [
      circle.id,
      { name: circle.name, slug: (circle as { slug?: string | null }).slug ?? null },
    ]),
  );
}

export async function getEvents() {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_images(id, url, sort_order)")
    .order("start_at", { ascending: true });

  if (error) return { events: [] as EventWithPlace[], error };

  const rows = (data ?? []) as (EventRow & { event_images: EventImage[] | null })[];
  const venues = await venuesById(
    [...new Set(rows.map((event) => event.venue_id).filter(Boolean))] as string[],
  );
  const circles = await circlesById(
    [...new Set(rows.map((event) => event.circle_id).filter(Boolean))] as string[],
  );

  return {
    events: rows.map((event) => ({
      ...event,
      genre: parseLabels(event.genre),
      region: event.region || (event.venue_id ? venues[event.venue_id]?.region ?? null : null),
      ...resolvePlace(event, event.venue_id ? venues[event.venue_id]?.name : null),
      ...pinFields(event, event.venue_id ? venues[event.venue_id] : undefined),
      ...resolveOrganizer(
        event,
        event.circle_id ? circles[event.circle_id]?.name : null,
      ),
      venueSlug: event.venue_id ? (venues[event.venue_id]?.slug ?? null) : null,
      circleSlug: event.circle_id ? (circles[event.circle_id]?.slug ?? null) : null,
      images: sortedImages(event.event_images),
      files: [],
    })),
    error: null,
  };
}

function mapRelatedEvents(
  rows: (EventRow & { event_images: EventImage[] | null })[],
) {
  return rows.map((event) => ({
    ...event,
    genre: parseLabels(event.genre),
    region: event.region,
    ...resolvePlace(event, null),
    ...pinFields(event),
    ...resolveOrganizer(event, null),
    venueSlug: null,
    circleSlug: null,
    images: sortedImages(event.event_images),
    files: [],
  }));
}

export async function getEventsByVenueId(venueId: string) {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_images(id, url, sort_order)")
    .eq("venue_id", venueId)
    .order("start_at", { ascending: true });

  if (error) return { events: [] as EventWithPlace[], error };

  const rows = (data ?? []) as (EventRow & { event_images: EventImage[] | null })[];
  return { events: mapRelatedEvents(rows), error: null };
}

export async function getEventsByCircleId(circleId: string) {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_images(id, url, sort_order)")
    .eq("circle_id", circleId)
    .order("start_at", { ascending: true });

  if (error) return { events: [] as EventWithPlace[], error };

  const rows = (data ?? []) as (EventRow & { event_images: EventImage[] | null })[];
  return { events: mapRelatedEvents(rows), error: null };
}

export async function getEvent(id: string) {
  const supabase = createSupabaseClient();
  const column = isUuid(id) ? "id" : "slug";
  let { data, error } = await supabase
    .from("events")
    .select("*, event_images(id, url, sort_order), event_files(id, url, label, sort_order)")
    .eq(column, id)
    .maybeSingle();
  if (error) {
    ({ data, error } = await supabase
      .from("events")
      .select("*, event_images(id, url, sort_order)")
      .eq(column, id)
      .maybeSingle());
  }

  if (error) return { event: null, error };
  if (!data) return { event: null, error: null };

  const event = data as EventRow & {
    event_images: EventImage[] | null;
    event_files?: Attachment[] | null;
  };
  const venues = await venuesById(event.venue_id ? [event.venue_id] : []);
  const circles = await circlesById(event.circle_id ? [event.circle_id] : []);

  return {
    event: {
      ...event,
      genre: parseLabels(event.genre),
      region: event.region || (event.venue_id ? venues[event.venue_id]?.region ?? null : null),
      ...resolvePlace(event, event.venue_id ? venues[event.venue_id]?.name : null),
      ...pinFields(event, event.venue_id ? venues[event.venue_id] : undefined),
      ...resolveOrganizer(
        event,
        event.circle_id ? circles[event.circle_id]?.name : null,
      ),
      venueSlug: event.venue_id ? (venues[event.venue_id]?.slug ?? null) : null,
      circleSlug: event.circle_id ? (circles[event.circle_id]?.slug ?? null) : null,
      images: sortedImages(event.event_images),
      files: sortedAttachments(event.event_files),
    } satisfies EventWithPlace,
    error: null,
  };
}

export function formatEventDate(value: string) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(new Date(value));
}

export function eventDateKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function tokyoTodayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function eventEndKey(event: { start_at: string; end_at: string | null }) {
  return eventDateKey(event.end_at || event.start_at);
}

export function isPastEvent(
  event: { start_at: string; end_at: string | null; is_year_round?: boolean | null },
  today = tokyoTodayKey(),
) {
  if (isYearRoundEvent(event)) return false;
  return eventEndKey(event) < today;
}

export function isCurrentEvent(
  event: { start_at: string; end_at: string | null; is_year_round?: boolean | null },
  today = tokyoTodayKey(),
) {
  if (isYearRoundEvent(event)) return false;
  return eventDateKey(event.start_at) <= today && eventEndKey(event) >= today;
}

/** 投稿から7日間（「週末どこいく」の週次チェック想定） */
const NEW_EVENT_MS = 7 * 24 * 60 * 60 * 1000;

export function isNewEvent(
  event: { created_at?: string | null },
  now = Date.now(),
) {
  if (!event.created_at) return false;
  const created = new Date(event.created_at).getTime();
  if (!Number.isFinite(created)) return false;
  const age = now - created;
  return age >= 0 && age < NEW_EVENT_MS;
}

export function formatEventDateRange(startAt: string, endAt?: string | null) {
  const startLabel = formatEventDate(startAt);
  if (!endAt || eventDateKey(startAt) === eventDateKey(endAt)) return startLabel;
  return `${startLabel} 〜 ${formatEventDate(endAt)}`;
}

/** 一覧・詳細用の日程表示。定期は自由記述を優先。 */
export function formatEventScheduleLabel(event: {
  start_at: string;
  end_at?: string | null;
  is_year_round?: boolean | null;
  year_round_text?: string | null;
}) {
  if (isYearRoundEvent(event)) {
    const text = event.year_round_text?.trim();
    return text || "定期";
  }
  return formatEventDateRange(event.start_at, event.end_at);
}

export function sortEventsForList<
  T extends {
    start_at: string;
    end_at: string | null;
    is_year_round?: boolean | null;
  },
>(events: T[]) {
  const today = tokyoTodayKey();
  return [...events].sort((a, b) => {
    const aPast = isPastEvent(a, today);
    const bPast = isPastEvent(b, today);
    if (aPast !== bPast) return aPast ? 1 : -1;

    if (aPast) {
      const byEnd = eventEndKey(b).localeCompare(eventEndKey(a));
      if (byEnd !== 0) return byEnd;
      return eventDateKey(b.start_at).localeCompare(eventDateKey(a.start_at));
    }

    const aYear = isYearRoundEvent(a);
    const bYear = isYearRoundEvent(b);
    if (aYear !== bYear) return aYear ? 1 : -1;
    if (aYear && bYear) {
      return eventDateKey(b.start_at).localeCompare(eventDateKey(a.start_at));
    }

    const aCurrent = isCurrentEvent(a, today);
    const bCurrent = isCurrentEvent(b, today);
    if (aCurrent !== bCurrent) return aCurrent ? -1 : 1;

    // 開催中・未開始とも、同日なら終了が早い方を先に
    if (aCurrent) {
      const byEnd = eventEndKey(a).localeCompare(eventEndKey(b));
      if (byEnd !== 0) return byEnd;
      return eventDateKey(a.start_at).localeCompare(eventDateKey(b.start_at));
    }

    const byStart = eventDateKey(a.start_at).localeCompare(eventDateKey(b.start_at));
    if (byStart !== 0) return byStart;
    return eventEndKey(a).localeCompare(eventEndKey(b));
  });
}
