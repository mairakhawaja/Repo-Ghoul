import { useState } from 'react';
import { diffDigits } from './digits.js';
/*
 * Number pop-in, from transitions.dev (https://transitions.dev): changed digits swap on a drum,
 * the old one leaving upward and the new one springing into place. Digits both numbers share
 * stay still. The keyframes are in number-pop-in.css, with the transitions.dev credit.
 */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const text = String(value);
  const [state, setState] = useState({ text, cells: diffDigits(text, text), id: 0 });
  // The new cells are worked out during render, so the old digit never shows a wrong frame.
  if (state.text !== text) {
    setState({ text, cells: diffDigits(state.text, text), id: state.id + 1 });
  }
  const cells = state.text === text ? state.cells : diffDigits(state.text, text);
  return (
    <strong
      key={state.id}
      className={`${className ?? ''} t-digit-group${state.id > 0 ? ' is-animating' : ''}`.trim()}
    >
      {cells.map((cell, i) =>
        cell.old === undefined ? (
          <span key={i} className="t-digit" {...(cell.same ? { 'data-same': '' } : {})}>
            {cell.ch}
          </span>
        ) : (
          <span
            key={i}
            className="t-digit-slot"
            {...(cell.stagger > 0 ? { 'data-stagger': String(cell.stagger) } : {})}
          >
            <span className="t-digit-old" aria-hidden="true">
              {cell.old}
            </span>
            <span className="t-digit">{cell.ch}</span>
          </span>
        ),
      )}
    </strong>
  );
}
