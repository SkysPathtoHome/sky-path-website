"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";

// Zeffy's form can take several seconds to appear. An iframe paints white
// while it loads, so without this the main donation call to action is a blank
// box for long enough that people assume it's broken.
//
// The form is cross-origin and can't be sized to its content: Zeffy's own
// embed script offers no auto-resize, its iframe-resizer child and its
// `{ id: "zeffy-iframe", height }` messages both just echo the frame height
// (the layout pads itself to fill whatever it's given), so the only usable
// signal is the "step-changed" message it posts as a donor moves through
// the form.
//
// A frame that is shorter than the form makes the form scroll inside the
// frame, and on a phone that traps people: the frame fills the screen, a
// swipe moves only the form, and the page underneath will not move unless
// they find the thin strip beside it. So the frame must always be at least
// as tall as the tallest thing the step can show. Heights below were
// measured on the live form (2026-12-11) with a margin for error messages:
//
// - "selection" (amount picker) and "pushMonthly" (monthly upsell): 490 to
//   630px, tallest on a narrow phone with Monthly picked.
// - "payment": about 1,200 to 1,500px when it opens, but it grows to 2,400
//   to 2,800px once a donor picks Card (card fields plus name, email and
//   address appear) and ticks the in-honor, notify and organization boxes.
//   The narrower the frame, the taller the form. Zeffy sends no message
//   when it grows, so the frame takes the full height as soon as the
//   payment step opens; the form pads the unused space with its own
//   background. Greg found the full 2,600 to 3,000px too long (12-11), so
//   the payment heights cover Card plus error messages (2,000 to 2,350px)
//   but not all three optional boxes ticked at once; that rare case
//   scrolls inside the frame for the last few hundred px.

const ZEFFY_ORIGIN = "https://www.zeffy.com";

// [frame narrower than this many px, compact height, payment height]
const HEIGHTS: ReadonlyArray<readonly [number, number, number]> = [
  [300, 680, 2480],
  [360, 580, 2380],
  [450, 580, 2240],
  [Infinity, 580, 2120],
];

function heightsFor(width: number | null) {
  // Before the first measurement assume the narrowest frame: too tall only
  // leaves blank space, too short brings the trapped scrolling back.
  const row = HEIGHTS.find(([maxWidth]) => (width ?? 0) < maxWidth) ?? HEIGHTS[0];
  return { compact: row[1], payment: row[2] };
}

type ZeffyMessage = {
  type?: unknown;
  step?: unknown;
};

export default function ZeffyDonationForm() {
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== ZEFFY_ORIGIN) return;
      const data = event.data as ZeffyMessage | null;
      if (
        data &&
        typeof data === "object" &&
        data.type === "zeffy-embed:step-changed" &&
        typeof data.step === "string"
      ) {
        setStep(data.step);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const { compact, payment } = heightsFor(width);
  const height = step === "payment" ? payment : compact;

  return (
    <div ref={wrapperRef} className="relative mt-4 overflow-hidden rounded-lg bg-brand-white">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
          <p className="animate-pulse text-sm text-brand-charcoal/60">
            Loading the donation form&hellip;
          </p>
        </div>
      )}

      <iframe
        title="Donation form for Sky's Path to Home, powered by Zeffy"
        src={siteConfig.zeffyDonationFormUrl}
        onLoad={() => setLoaded(true)}
        style={{ height }}
        className={`relative w-full border-0 transition-[height,opacity] duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        allow="payment"
      />

      <noscript>
        <p className="p-4 text-sm text-brand-charcoal">
          <a
            href={siteConfig.zeffyDonationPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-purple hover:underline"
          >
            Open our donation form
          </a>{" "}
          to give online.
        </p>
      </noscript>
    </div>
  );
}
