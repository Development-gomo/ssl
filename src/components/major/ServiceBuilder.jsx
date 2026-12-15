// src/components/major/ServiceBuilder.jsx
// Renders the ACF Flexible Content field "page_builder_service" on the Service CPT ("service").
// Uses every PageBuilder section; add service-only sections to the registry below.
import PageBuilder, { SECTIONS } from "./PageBuilder";

const REGISTRY = {
  ...SECTIONS,
  // e.g. service_gallery_section: ServiceGallery,
};

export default function ServiceBuilder({ sections, entry }) {
  return <PageBuilder sections={sections} entry={entry} registry={REGISTRY} />;
}
