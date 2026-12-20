import { absoluteUrl } from '../api/images';
import type { UploadItem } from '../types';
import { reasonCopy } from '../utils/reasons';

interface Props {
  item: UploadItem;
  onRemove: (item: UploadItem) => void;
}

const STATUS_TEXT: Partial<Record<UploadItem['status'], string>> = {
  UPLOADING: 'Uploading…',
  PENDING: 'Queued…',
  PROCESSING: 'Checking photo…',
};

export function ImageCard({ item, onRemove }: Props) {
  const src = item.serverPreview ? absoluteUrl(item.serverPreview) : item.localPreview;
  const busyText = STATUS_TEXT[item.status];
  const primary = item.reasons[0];

  return (
    <figure className="card" data-status={item.status}>
      <div className="card__media">
        {src ? <img src={src} alt={item.name} loading="lazy" /> : <div className="card__placeholder">{item.name}</div>}
        {busyText && (
          <div className="card__overlay">
            <span className="spinner" />
            <span>{busyText}</span>
          </div>
        )}
        {!busyText && (
          <button className="card__delete" aria-label={`Delete ${item.name}`} onClick={() => onRemove(item)}>
            🗑
          </button>
        )}
      </div>
      {primary && (
        <figcaption className="card__reason">
          <span className="tooltip-anchor" tabIndex={0}>
            {reasonCopy(primary).label}
            {item.reasons.length > 1 && ` +${item.reasons.length - 1}`}
            <span className="tooltip" role="tooltip">
              <strong>Try again</strong>
              {item.reasons.map((r) => (
                <span key={r}>{reasonCopy(r).detail}</span>
              ))}
            </span>
          </span>
        </figcaption>
      )}
    </figure>
  );
}
