import type { DateOnly } from "@/lib/date-only";

type SlotTimes = {
  startTime: string;
  endTime: string;
};

export type TimeSlotDraft = SlotTimes & {
  id: string;
  date: DateOnly;
  previousTimes?: SlotTimes;
};

export type TimeSlotUpdate = Partial<Omit<TimeSlotDraft, "id" | "date">>;

export type NoticeState =
  | {
      type: "success" | "error";
      message: string;
    }
  | null;

export type CopyState = "idle" | "copied" | "error";
