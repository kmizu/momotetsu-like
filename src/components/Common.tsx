import { ReactNode, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Action, GameState } from '../game/types';
export type PlayProps = { s: GameState; dispatch: (action: Action) => void; locked: boolean };
export const yen = (n: number) => n.toLocaleString('ja-JP') + '万円';
export function Panel({
  title,
  children,
  close,
  extra = '',
}: {
  title: string;
  children: ReactNode;
  close?: () => void;
  extra?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => {
      if (prev instanceof HTMLElement) prev.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="shade">
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={'panel ' + extra}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && close) {
            e.stopPropagation();
            close();
          }
          if (e.key === 'Tab') {
            const items = panel.current!.querySelectorAll<HTMLElement>(
              'button:enabled,input:enabled,select:enabled',
            );
            if (!items.length) {
              e.preventDefault();
              return;
            }
            if (e.shiftKey && (e.target === items[0] || e.target === panel.current)) {
              e.preventDefault();
              items[items.length - 1].focus();
            } else if (!e.shiftKey && e.target === items[items.length - 1]) {
              e.preventDefault();
              items[0].focus();
            }
          }
        }}
      >
        <header>
          <h2 className="banner">{title}</h2>
          {close && (
            <button className="circle" aria-label="閉じる" onClick={close}>
              <X />
            </button>
          )}
        </header>
        <div className="sheet">{children}</div>
      </div>
    </div>
  );
}
export const Bar = ({ value, max, exp = false }: { value: number; max: number; exp?: boolean }) => (
  <div className={'bar' + (exp ? ' xp' : '')}>
    <div style={{ width: Math.max(0, Math.min(100, (value / max) * 100)) + '%' }} />
  </div>
);
