/** Health as text plus a bar. The number is always shown, so colour is never the only signal. */
export function HealthBar({ health }: { health: number }) {
  return (
    <div className="health">
      <p className="health-label">
        Health: <strong>{health}/100</strong>
      </p>
      <div className="bar" aria-hidden="true">
        <div className="bar-fill" style={{ width: `${health}%` }} />
      </div>
    </div>
  );
}
