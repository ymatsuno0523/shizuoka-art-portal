import {
  isCurrentEvent,
  isNewEvent,
  isPastEvent,
} from "@/lib/events";

/** 会期中（オレンジ）と差別化した落ち着いた赤 */
const NEW_BADGE = "#c45c5c";
const CURRENT_BADGE = "#db7e45";

const badgeClass =
  "inline-flex h-4 items-center rounded-full px-2 text-[10px] font-semibold leading-none text-white";

export default function EventStatusBadges({
  event,
}: {
  event: {
    start_at: string;
    end_at: string | null;
    created_at?: string | null;
  };
}) {
  if (isPastEvent(event)) {
    return (
      <span className="inline-flex h-5 items-center rounded-full bg-zinc-100 px-2.5 text-[10px] font-semibold leading-none text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
        過去の展示
      </span>
    );
  }

  const showNew = isNewEvent(event);
  const showCurrent = isCurrentEvent(event);
  if (!showNew && !showCurrent) return null;

  return (
    <>
      {showCurrent ? (
        <span className={badgeClass} style={{ backgroundColor: CURRENT_BADGE }}>
          会期中
        </span>
      ) : null}
      {showNew ? (
        <span className={badgeClass} style={{ backgroundColor: NEW_BADGE }}>
          NEW
        </span>
      ) : null}
    </>
  );
}
