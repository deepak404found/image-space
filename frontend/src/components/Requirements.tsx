import { ImageSection } from './ImageSection';

export function Requirements() {
  return (
    <ImageSection title="✓ Photo Requirements" defaultOpen={false}>
      <ul className="requirements">
        <li>JPG, PNG or HEIC, at least 512px on the shortest side</li>
        <li>Only one person in the photo</li>
        <li>Your face clearly visible, in focus, and not too far away</li>
        <li>A variety of backgrounds, lighting and outfits — near-duplicates are rejected</li>
      </ul>
    </ImageSection>
  );
}
