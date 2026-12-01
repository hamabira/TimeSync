"use client";

import { useEffect, useEffectEvent } from "react";
import { parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import { getCalendarDragRange } from "@/lib/date-range";

type Options = {
  calendar: HTMLDivElement | null;
  enabled?: boolean;
  onPreview: (range: DateRange | undefined) => void;
  onCommit: (range: DateRange) => void;
  onMonthSlide: (step: -1 | 1) => void;
};

export const touchRangeMiddleColor = "#D4D4D8";
// Reserve one-finger movement inside the calendar, but keep browser pinch-to-zoom.
export const calendarTouchSurface = "[touch-action:pinch-zoom]";

export function useCalendarTouchRange({ calendar, enabled = true, onPreview, onCommit, onMonthSlide }: Options) {
  const showPreview = useEffectEvent(onPreview);
  const commitRange = useEffectEvent(onCommit);
  const slideMonth = useEffectEvent(onMonthSlide);

  useEffect(() => {
    const root = calendar;
    if (!enabled || !root) return;
    const slop = 8;
    let gesture: {
      identifier: number;
      source: Element;
      anchor: Date;
      x: number;
      y: number;
      dragging: boolean;
    } | undefined;
    let navTarget: Element | null = null;

    function dateAt(target: Element | null) {
      const day = target?.closest<HTMLElement>("td[data-day]:not([data-hidden])");
      return day && root?.contains(day) && day.dataset.day ? parseISO(day.dataset.day) : undefined;
    }

    function rangeAt(anchor: Date, target: Element | null) {
      const day = dateAt(target);
      if (!day) return undefined;
      return getCalendarDragRange(anchor, day);
    }

    function clearGesture(resetPreview = true) {
      gesture?.source.removeEventListener("touchmove", move as EventListener);
      gesture?.source.removeEventListener("touchend", finish as EventListener);
      gesture?.source.removeEventListener("touchcancel", finish as EventListener);
      gesture = undefined;
      navTarget = null;
      if (resetPreview) showPreview(undefined);
    }

    function start(event: TouchEvent) {
      if (event.touches.length !== 1) {
        clearGesture();
        return;
      }
      const source = event.target;
      if (!(source instanceof Element)) return;
      const anchor = dateAt(source);
      const touch = event.changedTouches.item(0);
      if (!anchor || !touch) return;
      gesture = {
        identifier: touch.identifier, source, anchor,
        x: touch.clientX, y: touch.clientY, dragging: false,
      };
      // The original date element can leave the DOM during month navigation.
      source.addEventListener("touchmove", move as EventListener, { passive: false });
      source.addEventListener("touchend", finish as EventListener, { passive: false });
      source.addEventListener("touchcancel", finish as EventListener);
    }

    function move(event: TouchEvent) {
      if (!gesture) return;
      if (event.touches.length !== 1) {
        clearGesture();
        return;
      }
      const touch = Array.from(event.changedTouches).find(t => t.identifier === gesture?.identifier);
      if (!touch) return;
      if (!gesture.dragging) {
        const dx = Math.abs(touch.clientX - gesture.x);
        const dy = Math.abs(touch.clientY - gesture.y);
        if (Math.max(dx, dy) < slop) return;
        gesture.dragging = true;
      }
      // touch-action reserves the gesture before it starts; cancel the synthetic tap after a drag.
      if (!event.cancelable) {
        clearGesture();
        return;
      }
      event.preventDefault();
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const nav = target?.closest("[data-slide-month]:not(:disabled):not([aria-disabled=true])") ?? null;
      if (nav && nav !== navTarget && root?.contains(nav)) {
        const step = nav.getAttribute("data-slide-month");
        if (step === "-1" || step === "1") slideMonth(step === "-1" ? -1 : 1);
      }
      navTarget = nav;
      showPreview(rangeAt(gesture.anchor, target));
    }

    function finish(event: TouchEvent) {
      if (!gesture) return;
      const touch = Array.from(event.changedTouches).find(t => t.identifier === gesture?.identifier);
      if (!touch) return;
      if (gesture.dragging && event.type === "touchend") {
        if (event.cancelable) event.preventDefault();
        const selected = rangeAt(gesture.anchor, document.elementFromPoint(touch.clientX, touch.clientY));
        if (selected) {
          commitRange(selected);
        }
      }
      clearGesture();
    }

    function contextMenu(event: MouseEvent) {
      if (gesture) event.preventDefault();
    }

    root.addEventListener("touchstart", start, { passive: true });
    root.addEventListener("contextmenu", contextMenu);
    return () => {
      clearGesture(false);
      root.removeEventListener("touchstart", start);
      root.removeEventListener("contextmenu", contextMenu);
    };
  }, [calendar, enabled]);
}
