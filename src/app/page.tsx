"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createEvent } from "@/app/actions";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateRangePicker } from "@/components/date-range-picker";
import { getPresetDateRange } from "@/lib/date-range";
import { dateToDateOnly } from "@/lib/date-only";
import { createEventDraftKey, usePwaDraft } from "@/lib/pwa-draft-protection";

// Static HTML and hydration share the empty date display. The browser then
// reveals the range initialized from its own local calendar.
const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function Home() {
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const [eventName, setEventName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [initialDateRange] = useState<DateRange>(() => getPresetDateRange("week"));
  const [date, setDate] = useState<DateRange | undefined>(initialDateRange);
  const [initialDraftKey] = useState(() =>
    createEventDraftKey(
      "",
      "",
      initialDateRange.from ? dateToDateOnly(initialDateRange.from) : null,
      initialDateRange.to ? dateToDateOnly(initialDateRange.to) : null
    )
  );
  const currentDraftKey = createEventDraftKey(
    eventName,
    description,
    date?.from ? dateToDateOnly(date.from) : null,
    date?.to ? dateToDateOnly(date.to) : null
  );
  usePwaDraft(currentDraftKey !== initialDraftKey, isSubmitting);

  const trimmedName = eventName.trim();
  const blankName = eventName.length > 0 && !trimmedName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedName || !date?.from || !date?.to || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const result = await createEvent({
        name: trimmedName,
        description,
        startDate: dateToDateOnly(date.from),
        endDate: dateToDateOnly(date.to),
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        setIsSubmitting(false);
        return;
      }
      router.push(`/e/${result.eventId}`);
    } catch (error) {
      console.error(error);
      setErrorMessage("イベントを作成できませんでした。通信を確認してもう一度お試しください。");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-8">
      <Card className="-mx-4 overflow-hidden rounded-none border-0 shadow-lg ring-2 ring-slate-200 sm:mx-0 sm:rounded-xl">
        <CardHeader className="bg-slate-50/50 border-b-2 border-slate-200 pb-6">
          <h1 className="text-2xl font-bold text-slate-800">イベントを作成</h1>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="pt-8">
            <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="eventName" className="text-base font-semibold text-slate-700">
                  イベント名 <span className="text-red-500">*</span>
                </Label>
                <span id="event-name-hint" aria-live="polite" className={blankName ? "text-xs text-rose-700" : "text-xs text-slate-400"}>
                  {blankName ? "空白以外の文字を入力してください。" : `${eventName.length}/50`}
                </span>
              </div>
              <Input
                id="eventName"
                placeholder="例: プロジェクトキックオフ、週末の飲み会"
                value={eventName}
                aria-invalid={blankName}
                aria-describedby="event-name-hint"
                maxLength={50}
                onChange={(e) => setEventName(e.target.value)}
                required
                className="h-12 text-base transition-shadow focus-visible:ring-blue-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="description" className="text-base font-semibold text-slate-700">
                  メモ・詳細（任意）
                </Label>
                <span className="text-xs text-slate-400">{description.length}/200</span>
              </div>
              <Textarea
                id="description"
                placeholder={
                  "例: 場所は新宿周辺を予定しています。\nこの期間の中で都合の良い日と時間を教えてください！"
                }
                value={description}
                maxLength={200}
                onChange={(e) => setDescription(e.target.value)}
                className="resize-none h-24 transition-shadow focus-visible:ring-blue-500"
              />
            </div>

            <div className="flex flex-col space-y-2">
              <Label htmlFor="event-date-range" className="text-base font-semibold text-slate-700">
                対象期間 <span className="text-red-500">*</span>
              </Label>
              <DateRangePicker value={hydrated ? date : undefined} onChange={setDate} />
            </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 border-t-2 border-slate-200 bg-slate-50/50 p-6 sm:p-8">
            {errorMessage ? (
              <div
                role="alert"
                className="w-full rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {errorMessage}
              </div>
            ) : null}
            <p className="text-sm leading-6 text-slate-500">
              共有リンクを知っている人はイベントを閲覧できます。{" "}
              <Link className="font-semibold text-blue-700 underline-offset-4 hover:underline" href="/terms">
                利用規約
              </Link>
              と{" "}
              <Link className="font-semibold text-blue-700 underline-offset-4 hover:underline" href="/privacy">
                プライバシーポリシー
              </Link>
            </p>
            <Button
              type="submit"
              className="h-14 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-lg font-bold shadow-md transition-all hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98]"
              disabled={!trimmedName || !date?.from || !date?.to || isSubmitting}
            >
              {isSubmitting ? "作成中..." : "イベントを作成する"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
