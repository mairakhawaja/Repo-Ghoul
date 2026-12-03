/** Ambient and one-off effects inside Mulch's scene. All decorative, all hidden from assistive tech. */
const LAYERS = ['sky', 'trees', 'ground'] as const;
/** Three scene layers that drift very slightly at different speeds (parallax). */
export function SceneLayers() {
  return (
    <>
      {LAYERS.map((layer) => (
        <div key={layer} className={`scene-layer scene-layer--${layer}`} aria-hidden="true" />
      ))}
    </>
  );
}
interface Firefly {
  x: string;
  y: string;
  dx: string;
  dy: string;
  dur: string;
  delay: string;
}
/** Fixed paths, not random, so the markup is the same every render. */
const FIREFLIES: readonly Firefly[] = [
  { x: '12%', y: '66%', dx: '26cqw', dy: '-12cqh', dur: '19s', delay: '-4s' },
  { x: '72%', y: '72%', dx: '-22cqw', dy: '-16cqh', dur: '23s', delay: '-11s' },
  { x: '38%', y: '58%', dx: '18cqw', dy: '-20cqh', dur: '17s', delay: '-8s' },
  { x: '86%', y: '50%', dx: '-30cqw', dy: '8cqh', dur: '27s', delay: '-2s' },
  { x: '24%', y: '40%', dx: '30cqw', dy: '10cqh', dur: '21s', delay: '-15s' },
  { x: '58%', y: '78%', dx: '-14cqw', dy: '-26cqh', dur: '25s', delay: '-6s' },
];
/** A few glowing spores drift slowly across the scene. */
export function Fireflies() {
  return (
    <div className="fireflies" aria-hidden="true">
      {FIREFLIES.map((f, i) => (
        <span
          key={i}
          className="firefly"
          style={
            {
              left: f.x,
              top: f.y,
              '--dx': f.dx,
              '--dy': f.dy,
              '--dur': f.dur,
              '--delay': f.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
const SPARKS = [
  { x: 30, y: 30 },
  { x: 68, y: 22 },
  { x: 22, y: 54 },
  { x: 78, y: 48 },
  { x: 42, y: 16 },
  { x: 62, y: 62 },
  { x: 86, y: 30 },
  { x: 14, y: 38 },
  { x: 52, y: 10 },
] as const;
/** Sparkles that twinkle around Mulch while the Vet treats him. Staggered, then gone. */
export function Sparkles() {
  return (
    <div className="sparkles" aria-hidden="true">
      {SPARKS.map((s, i) => (
        <span
          key={i}
          className="sparkle"
          style={{ left: `${s.x}%`, top: `${s.y}%`, '--i': i } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
const SPORE = [
  '....KKKK....',
  '..KKYYYYKK..',
  '.KYYYWWYYYK.',
  '.KYYWWYYYOK.',
  'KYYYYYYYYYOK',
  'KYWYYYOYYYOK',
  'KYYYYYYYYOOK',
  'KYYYOYYYOOOK',
  '.KYYYYYOOOK.',
  '.KOYYYOOOOK.',
  '..KKOOOOKK..',
  '....KKKK....',
] as const;
const SPORE_FILL: Record<string, string> = {
  K: '#2e1a3a',
  Y: '#ffd166',
  W: '#f4e9d8',
  O: '#e8762b',
};
function SporeArt() {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" focusable="false">
      {SPORE.flatMap((row, y) =>
        [...row].map((ch, x) =>
          SPORE_FILL[ch] ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={SPORE_FILL[ch]} />
          ) : null,
        ),
      )}
    </svg>
  );
}
/** The spore Mulch hatches from: it wiggles, cracks, and its two halves fly apart. */
export function Spore() {
  return (
    <div className="spore" aria-hidden="true">
      <span className="spore-half spore-half--left">
        <SporeArt />
      </span>
      <span className="spore-half spore-half--right">
        <SporeArt />
      </span>
      <span className="spore-crack" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="hatch-spark" style={{ '--i': i } as React.CSSProperties} />
      ))}
    </div>
  );
}
