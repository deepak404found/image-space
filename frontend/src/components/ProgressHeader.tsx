import { MIN_PHOTOS, TARGET_PHOTOS } from '../config';

export function ProgressHeader({ accepted }: { accepted: number }) {
  const pct = Math.min(100, (accepted / TARGET_PHOTOS) * 100);
  return (
    <div className="progress">
      <div className="progress__row">
        <span className="progress__title">Uploaded Images</span>
        <span className="progress__count">
          <strong>{accepted}</strong> of {TARGET_PHOTOS}
        </span>
      </div>
      <div className="progress__track">
        <div
          className={`progress__bar${accepted >= MIN_PHOTOS ? ' progress__bar--ok' : ''}`}
          style={{ width: `${pct}%` }}
        />
        <span className="progress__min" style={{ left: `${(MIN_PHOTOS / TARGET_PHOTOS) * 100}%` }} title={`Minimum ${MIN_PHOTOS}`} />
      </div>
    </div>
  );
}
