// src/components/major/IndustryBuilder.jsx
// Renders the ACF Flexible Content field "page_builder_industry" on the Industry CPT ("industry").
// Uses every PageBuilder section; add industry-only sections to the registry below.
import PageBuilder, { SECTIONS } from "./PageBuilder";

const REGISTRY = {
  ...SECTIONS,
  // e.g. industry_gallery_section: IndustryGallery,
};

export default function IndustryBuilder({ sections, entry }) {
  return <PageBuilder sections={sections} entry={entry} registry={REGISTRY} />;
}
