import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { addMonths, format, isAfter, isBefore } from "date-fns";
import { ja } from "date-fns/locale";
import { Root, type DateRange } from "react-day-picker";

import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { DateRangePicker } from "@/components/date-range-picker";
import { touchRangeHint, touchRangeMiddleColor, useCalendarTouchRange } from "@/components/use-calendar-touch-range";
import { getMaxEndDate } from "@/lib/date-range";

const initialMonth = new Date(2026, 10, 1);

const firstMonth = new Date(2026, 0, 1);
const lastMonth = new Date(2031, 11, 1);

function shiftMonth(month: Date, step: number) {
  const next = addMonths(month, step);
  return isBefore(next, firstMonth) || isAfter(next, lastMonth) ? month : next;
}

function ProposalDayButton({ style, ...props }: ComponentProps<typeof CalendarDayButton>) {
  return (
    <CalendarDayButton
      {...props}
      locale={ja}
      style={props.modifiers.range_middle ? { ...style, backgroundColor: touchRangeMiddleColor } : style}
    />
  );
}

function MobileRangeProposal() {
  const [month, setMonth] = useState(initialMonth);
  const [saved, setSaved] = useState<DateRange>();
  const [firstTap, setFirstTap] = useState<Date>();
  const [preview, setPreview] = useState<DateRange>();
  const [calendar, setCalendar] = useState<HTMLDivElement | null>(null);

  useCalendarTouchRange({
    calendar,
    onPreview: setPreview,
    onCommit: (range) => { setSaved(range); setFirstTap(undefined); },
    onMonthSlide: (step) => setMonth(current => shiftMonth(current, step)),
  });

  return (
    <div ref={setCalendar} className="w-fit select-none">
      <p className="text-sm text-muted-foreground">{touchRangeHint}</p>
      <div className="flex justify-between">
        <button data-slide-month="-1" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))}>前の月</button>
        <button data-slide-month="1" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>次の月</button>
      </div>
      <Calendar className="[--cell-size:min(2.75rem,calc((100vw-2.5rem)/7))]" mode="range" month={month} hideNavigation fixedWeeks locale={ja}
        components={{ Root, DayButton: ProposalDayButton }}
        disabled={firstTap && !preview ? { after: getMaxEndDate(firstTap) } : undefined}
        showOutsideDays={false} selected={preview ?? (firstTap ? { from: firstTap } : saved)}
        onSelect={(_, day) => {
          if (!firstTap || isBefore(day, firstTap)) setFirstTap(day);
          else if (!isAfter(day, getMaxEndDate(firstTap))) {
            setSaved({ from: firstTap, to: day });
            setFirstTap(undefined);
          }
        }} />
      <output>{saved?.from && saved.to
        ? [saved.from, saved.to].map(d => format(d, "yyyy/M/d")).join(" – ")
        : "未選択"}</output>
    </div>
  );
}

function Compare() {
  const [value, setValue] = useState<DateRange>({ from: initialMonth, to: initialMonth });
  return <main className="grid gap-6 p-4 md:grid-cols-2">
    <section><h2>現在のタップ選択</h2><DateRangePicker enableTouchRange={false} value={value} onChange={range => range && setValue(range)} /></section>
    <section><h2>スライド選択案</h2><MobileRangeProposal /></section>
  </main>;
}

export default { title: "Review/Mobile range", component: Compare, parameters: { layout: "fullscreen", nextjs: { appDirectory: false } } } satisfies Meta<typeof Compare>;
export const Comparison: StoryObj<typeof Compare> = {};
