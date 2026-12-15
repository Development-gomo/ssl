// src/components/major/CaseBuilder.jsx
// Renders the ACF Flexible Content field "page_builder_case" on the Case CPT ("case").
// Uses every PageBuilder section; add case-only sections to the registry below.
import PageBuilder, { SECTIONS } from "./PageBuilder";

const REGISTRY = {
  ...SECTIONS,
  // e.g. case_gallery_section: CaseGallery,
};

export default function CaseBuilder({ sections, entry }) {
  return <PageBuilder sections={sections} entry={entry} registry={REGISTRY} />;
}
