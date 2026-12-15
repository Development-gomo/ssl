// ACF layout: industries_section
// Fields: eyebrow, title (*highlight*), intro, industries (Relationship → Industry, Post ID;
//         empty = all), default_active (Number, 1-based), button_label ("Learn more")
import { getIndustryCards } from "@/lib/entries";
import HomeIndustryTabs from "./HomeIndustryTabs";

export default async function HomeIndustries({ data }) {
  const industries = await getIndustryCards(data.industries);
  if (!industries.length) return null;
  return (
    <HomeIndustryTabs
      industries={industries}
      eyebrow={data.eyebrow}
      title={data.title}
      intro={data.intro}
      buttonLabel={data.button_label || "Learn more"}
      defaultActive={data.default_active}
    />
  );
}
