import {
  isCurrentEvent,
  isNewEvent,
  isPastEvent,
  isYearRoundEvent,
} from "@/lib/events";

/** 会期中（オレンジ）と差別化した落ち着いた赤 */
const NEW_BADGE = "#c45c5c";
const CURRENT_BADGE = "#db7e45";
const YEAR_ROUND_BADGE = "#b78c4d";

const badgeClass =
  "inline-flex h-4 items-center rounded-full px-2 text-[10px] font-semibold leading-none text-white";

export default function EventStatusBadges({
  event,
}: {
  event: {
    start_at: string;
    end_at: string | null;
    created_at?: string | null;
    is_year_round?: boolean | null;
  };
}) {
  if (isPastEvent(event)) {
    return (
      <span className="inline-flex h-5 items-center rounded-full bg-zinc-100 px-2.5 text-[10px] font-semibold leading-none text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
        過去の展示
      </span>
    );
  }

  const yearRound = isYearRoundEvent(event);
  const showNew = isNewEvent(event);
  const showCurrent = !yearRound && isCurrentEvent(event);
  if (!yearRound && !showNew && !showCurrent) return null;

  return (
    <span className="inline-flex items-center gap-1.5">
      {yearRound ? (
        <span className={badgeClass} style={{ backgroundColor: YEAR_ROUND_BADGE }}>
          定期
        </span>
      ) : null}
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
    </span>
  );
}
