// src/components/major/DestinationBuilder.jsx
// Renders the ACF Flexible Content field "page_builder_destination" on the Destination CPT ("destination").
// Uses every PageBuilder section; add destination-only sections to the registry below.
import PageBuilder, { SECTIONS } from "./PageBuilder";

const REGISTRY = {
  ...SECTIONS,
  // e.g. destination_gallery_section: DestinationGallery,
};

export default function DestinationBuilder({ sections, entry }) {
  return <PageBuilder sections={sections} entry={entry} registry={REGISTRY} />;
}
