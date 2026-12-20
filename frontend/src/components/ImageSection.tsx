import { useState, type ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  tone?: 'success' | 'danger' | 'neutral';
  defaultOpen?: boolean;
  children: ReactNode;
}

export function ImageSection({ title, subtitle, tone = 'neutral', defaultOpen = true, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`section section--${tone}`}>
      <button className="section__header" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <span className={`chevron${open ? ' chevron--open' : ''}`}>⌃</span>
      </button>
      {open && <div className="section__body">{children}</div>}
    </section>
  );
}
