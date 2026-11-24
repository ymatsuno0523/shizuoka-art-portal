"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { eventEndKey, formatEventDate, isNewEvent } from "@/lib/events";
import { contentHref } from "@/lib/slug";

type CalendarEvent = {
  id: string;
  slug?: string | null;
  title: string;
  start_at: string;
  end_at: string | null;
  created_at?: string | null;
  placeLabel: string | null;
};

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
/** マップ選択色と同系。継続は通常より一段控えめでよいが、色の説明は揃える */
const ONGOING_DOT = "#db7e45";
const NEW_BADGE = "#c45c5c";
const ONGOING_MIN_DAYS = 7;

function tokyoParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function ymdKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function eventDayKeys(startAt: string, endAt: string | null) {
  const start = tokyoParts(new Date(startAt));
  const end = tokyoParts(new Date(endAt || startAt));
  const first = ymdKey(start.year, start.month, start.day);
  const last = ymdKey(end.year, end.month, end.day);
  if (last < first) return [first];

  const keys: string[] = [];
  let year = start.year;
  let month = start.month;
  let day = start.day;
  while (keys.length < 366) {
    const key = ymdKey(year, month, day);
    keys.push(key);
    if (key >= last) break;
    const next = new Date(year, month - 1, day + 1);
    year = next.getFullYear();
    month = next.getMonth() + 1;
    day = next.getDate();
  }
  return keys;
}

function isOngoingEvent(event: CalendarEvent) {
  return eventDayKeys(event.start_at, event.end_at).length >= ONGOING_MIN_DAYS;
}

/** 通常を上、継続を下。同種は終了が早い方を上。終了同日は順不同。 */
function sortDayEvents(events: CalendarEvent[]) {
  return [...events].sort((a, b) => {
    const aOngoing = isOngoingEvent(a);
    const bOngoing = isOngoingEvent(b);
    if (aOngoing !== bOngoing) return aOngoing ? 1 : -1;
    return eventEndKey(a).localeCompare(eventEndKey(b));
  });
}

function monthCells(year: number, month: number) {
  const startWeekday = new Date(
    `${year}-${String(month).padStart(2, "0")}-01T00:00:00+09:00`,
  ).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function dayMark(
  dayEvents: CalendarEvent[],
): "short" | "ongoing" | null {
  if (dayEvents.length === 0) return null;
  if (dayEvents.some((event) => !isOngoingEvent(event))) return "short";
  return "ongoing";
}

export default function EventCalendar({ events }: { events: CalendarEvent[] }) {
  const today = tokyoParts(new Date());
  const [cursor, setCursor] = useState({ year: today.year, month: today.month });
  const [selectedKey, setSelectedKey] = useState(ymdKey(today.year, today.month, today.day));

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      for (const key of eventDayKeys(event.start_at, event.end_at)) {
        const list = map.get(key) ?? [];
        list.push(event);
        map.set(key, list);
      }
    }
    for (const [key, list] of map) {
      map.set(key, sortDayEvents(list));
    }
    return map;
  }, [events]);

  const cells = monthCells(cursor.year, cursor.month);
  const selectedEvents = eventsByDay.get(selectedKey) ?? [];
  const selectedInMonth = selectedKey.startsWith(
    `${cursor.year}-${String(cursor.month).padStart(2, "0")}`,
  );

  function shiftMonth(delta: number) {
    const date = new Date(cursor.year, cursor.month - 1 + delta, 1);
    setCursor({ year: date.getFullYear(), month: date.getMonth() + 1 });
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="rounded-lg px-2 py-1 text-sm text-zinc-500"
        >
          ‹
        </button>
        <p className="text-sm font-semibold">
          {cursor.year}年{cursor.month}月
        </p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="rounded-lg px-2 py-1 text-sm text-zinc-500"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] text-zinc-500">
        {WEEKDAYS.map((label) => (
          <div key={label} className="py-1">
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-2">
        {cells.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} />;
          const key = ymdKey(cursor.year, cursor.month, day);
          const mark = dayMark(eventsByDay.get(key) ?? []);
          const isSelected = selectedKey === key;
          const isToday =
            cursor.year === today.year &&
            cursor.month === today.month &&
            day === today.day;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedKey(key)}
              className="relative mx-auto flex h-9 w-9 items-start justify-center pt-[2px] text-sm"
            >
              <span
                className={`flex h-[26px] w-[26px] items-center justify-center rounded-full ${
                  isToday
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : isSelected
                      ? "bg-zinc-100 dark:bg-zinc-800"
                      : ""
                }`}
              >
                {day}
              </span>
              {mark ? (
                <span
                  className={`pointer-events-none absolute bottom-0 left-1/2 h-[6px] w-[6px] -translate-x-1/2 rounded-full ${
                    mark === "short" ? "bg-zinc-900 dark:bg-zinc-100" : ""
                  }`}
                  style={
                    mark === "ongoing"
                      ? { backgroundColor: ONGOING_DOT }
                      : undefined
                  }
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[6px] w-[6px] rounded-full bg-zinc-900 dark:bg-zinc-100" />
          通常のイベント
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-[6px] w-[6px] rounded-full"
            style={{ backgroundColor: ONGOING_DOT }}
          />
          1週間以上の継続イベント（休館日含む）
        </span>
      </div>

      <div className="mt-5">
        {!selectedInMonth ? (
          <p className="text-sm text-zinc-500">日付を選ぶと、その日のイベントが出ます。</p>
        ) : selectedEvents.length === 0 ? (
          <p className="text-sm text-zinc-500">この日のイベントはありません。</p>
        ) : (
          <ul className="space-y-2">
            {selectedEvents.map((event) => {
              const ongoing = isOngoingEvent(event);
              const showNew = isNewEvent(event);
              return (
                <li key={event.id}>
                  <Link
                    href={contentHref("events", event)}
                    className="press-card block rounded-[8px] border border-zinc-200 px-3 py-2 dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs text-zinc-500">
                        {formatEventDate(event.start_at)}
                        {event.end_at ? ` 〜 ${formatEventDate(event.end_at)}` : null}
                      </p>
                      {ongoing ? (
                        <span
                          className="inline-flex h-5 items-center rounded-full px-2 text-[10px] font-semibold leading-none text-white"
                          style={{ backgroundColor: ONGOING_DOT }}
                        >
                          継続
                        </span>
                      ) : null}
                      {showNew ? (
                        <span
                          className="inline-flex h-4 items-center rounded-full px-2 text-[10px] font-semibold leading-none text-white"
                          style={{ backgroundColor: NEW_BADGE }}
                        >
                          NEW
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-semibold">{event.title}</p>
                    {event.placeLabel ? (
                      <p className="mt-0.5 truncate text-sm text-zinc-600 dark:text-zinc-400">
                        {event.placeLabel}
                      </p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
