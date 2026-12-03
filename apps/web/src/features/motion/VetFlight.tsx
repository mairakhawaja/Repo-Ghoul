import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import vetArt from '../../assets/scene/vet-1.png';
import type { Step } from './choreography.js';
import { EASE_IN_OUT, T } from './timings.js';
/** The firefly Vet sprite is shown at 1x so its pixels stay crisp. */
export const VET_SIZE = { w: 80, h: 83 } as const;
interface Flight {
  /** The empty perch in the Vet card: where the Vet leaves from and returns to. */
  portraitRef: RefObject<HTMLSpanElement | null>;
  /** Mulch's scene: where the Vet hovers. */
  sceneRef: RefObject<HTMLDivElement | null>;
}
const FlightContext = createContext<Flight | null>(null);
export function VetFlightProvider({ children }: { children: ReactNode }) {
  const portraitRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const value = useMemo(() => ({ portraitRef, sceneRef }), []);
  return <FlightContext.Provider value={value}>{children}</FlightContext.Provider>;
}
/** Null outside the provider (unit tests render pieces on their own). */
export const useVetFlight = (): Flight | null => useContext(FlightContext);
interface Point {
  x: number;
  y: number;
}
const topLeftOf = (r: DOMRect): Point => ({
  x: r.left + r.width / 2 - VET_SIZE.w / 2,
  y: r.top + r.height / 2 - VET_SIZE.h / 2,
});
/** Over Mulch's upper right, clear of the health read-out. */
const hoverOf = (r: DOMRect): Point => ({
  x: r.left + r.width * 0.7 - VET_SIZE.w / 2,
  y: r.top + r.height * 0.06,
});
const place = (p: Point, rotate: number): string =>
  `translate(${p.x}px, ${p.y}px) rotate(${rotate}deg)`;
/**
 * The firefly Vet in flight. It lives at the page root, outside the cards, so it can cross from
 * the clipboard to the device. Only `transform` is animated (WAAPI, on the compositor), and a new
 * step cancels a flight in progress.
 */
export function VetFlyer({ step, reduced }: { step: Step; reduced: boolean }) {
  const flight = useVetFlight();
  const ref = useRef<HTMLDivElement>(null);
  const running = useRef<Animation | null>(null);
  const lastHover = useRef<Point | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stop = () => {
      running.current?.cancel();
      running.current = null;
    };
    const fly = (from: Point, to: Point, kind: 'out' | 'back') => {
      stop();
      const rotFrom = kind === 'out' ? 0 : 3;
      const rotTo = kind === 'out' ? 3 : 0;
      const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 70 };
      el.style.transform = place(from, rotFrom);
      el.dataset.state = kind;
      const a = el.animate(
        [
          { transform: place(from, rotFrom) },
          { transform: place(mid, -8), offset: 0.55 },
          { transform: place(to, rotTo) },
        ],
        { duration: kind === 'out' ? T.flyOut : T.flyBack, easing: EASE_IN_OUT, fill: 'forwards' },
      );
      running.current = a;
      a.finished
        .then(() => {
          el.style.transform = place(to, rotTo);
          el.dataset.state = kind === 'out' ? 'hover' : 'hidden';
          a.cancel();
          if (running.current === a) running.current = null;
        })
        .catch(() => {});
    };
    const portrait = flight?.portraitRef.current;
    const scene = flight?.sceneRef.current;
    if (reduced || !portrait || !scene) {
      stop();
      el.dataset.state = 'hidden';
      return;
    }
    if (step === 'heal-out') {
      const to = hoverOf(scene.getBoundingClientRect());
      lastHover.current = to;
      fly(topLeftOf(portrait.getBoundingClientRect()), to, 'out');
    } else if (step === 'heal-back') {
      const from = lastHover.current ?? hoverOf(scene.getBoundingClientRect());
      fly(from, topLeftOf(portrait.getBoundingClientRect()), 'back');
    } else if (step === 'idle' || step === 'break' || step === 'reset' || step === 'fade') {
      stop();
      el.dataset.state = 'hidden';
    }
  }, [step, reduced, flight]);
  return (
    <div ref={ref} className="vet-flyer" data-state="hidden" aria-hidden="true">
      <div className="vet-flyer__tilt">
        <img
          className="vet-flyer__img"
          src={vetArt}
          width={VET_SIZE.w}
          height={VET_SIZE.h}
          alt=""
        />
        <span className="vet-glow vet-glow--left" />
        <span className="vet-glow vet-glow--right" />
        <span className="vet-glow vet-glow--tail" />
      </div>
    </div>
  );
}
export { vetArt };
