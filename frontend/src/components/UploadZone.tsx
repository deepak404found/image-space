import { useRef, useState, type DragEvent } from 'react';
import { ACCEPT_ATTR } from '../utils/validateFile';

interface Props {
  onFiles: (files: File[]) => void;
  busy: boolean;
}

export function UploadZone({ onFiles, busy }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <div
      className={`dropzone${dragging ? ' dropzone--active' : ''}`}
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
    >
      <span className={`btn-primary${busy ? ' btn-primary--busy' : ''}`}>
        {busy ? (
          <>
            <span className="spinner spinner--light" /> Uploading...
          </>
        ) : (
          <>⇪ Upload files</>
        )}
      </span>
      <p className="dropzone__title">Click to upload or drag and drop</p>
      <p className="dropzone__hint">PNG, JPG, HEIC up to 120MB</p>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT_ATTR}
        hidden
        data-testid="file-input"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = ''; // allow re-selecting the same file
        }}
      />
    </div>
  );
}
