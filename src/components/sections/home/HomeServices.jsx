// ACF layout: services_section
// Fields: services (Relationship → Service, Post ID; empty = all services), link_label
// Cards come from the Service CPT: title, card_image/featured image, icon, short_description.
import { getServiceCards } from "@/lib/entries";
import HomeServicesCarousel from "./HomeServicesCarousel";

export default async function HomeServices({ data }) {
  const services = await getServiceCards(data.services);
  if (!services.length) return null;
  return <HomeServicesCarousel services={services} linkLabel={data.link_label || "Learn more"} afterHero={data._prev === "home_hero"} beforeIntro={data._next === "intro_section"} />;
}
