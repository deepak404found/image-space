import { ImageCard } from './components/ImageCard';
import { ImageSection } from './components/ImageSection';
import { ProgressHeader } from './components/ProgressHeader';
import { Requirements } from './components/Requirements';
import { UploadZone } from './components/UploadZone';
import { MIN_PHOTOS } from './config';
import { useImageUploads } from './hooks/useImageUploads';

export default function App() {
  const { inFlight, accepted, rejected, isUploading, addFiles, removeItem } = useImageUploads();

  return (
    <>
      <header className="topbar">
        <span className="logo">◆ Image Space</span>
      </header>
      <main className="layout">
        <aside className="sidebar">
          <h1>Upload photos</h1>
          <p className="lead">
            Now the fun begins! Select at least <b>{MIN_PHOTOS} of your best photos.</b> Uploading <b>a mix of close-ups,
            selfies and mid-range shots</b> can help the AI better capture your face and body type.
          </p>
          <UploadZone onFiles={addFiles} busy={isUploading} />
        </aside>

        <div className="content">
          <ProgressHeader accepted={accepted.length} />

          {inFlight.length > 0 && (
            <ImageSection title="Processing" subtitle="We're checking these photos against our guidelines.">
              <div className="grid">{inFlight.map((i) => <ImageCard key={i.key} item={i} onRemove={removeItem} />)}</div>
            </ImageSection>
          )}

          <ImageSection
            title="Accepted Photos"
            subtitle="These images passed our scoring test and will all be used to generate your AI photos."
            tone="success"
          >
            {accepted.length ? (
              <div className="grid">{accepted.map((i) => <ImageCard key={i.key} item={i} onRemove={removeItem} />)}</div>
            ) : (
              <p className="empty">No accepted photos yet.</p>
            )}
          </ImageSection>

          {rejected.length > 0 && (
            <ImageSection
              title="Some Photos Didn't Meet Our Guidelines"
              subtitle={
                accepted.length >= MIN_PHOTOS
                  ? `You can move to the next step as you've uploaded ${accepted.length} good photos. Replacing these is optional.`
                  : 'Hover over a reason to see how to fix it.'
              }
              tone="danger"
            >
              <div className="grid">{rejected.map((i) => <ImageCard key={i.key} item={i} onRemove={removeItem} />)}</div>
            </ImageSection>
          )}

          <Requirements />
        </div>
      </main>
    </>
  );
}
