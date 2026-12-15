// /industries/<slug> — single Industry entry (CPT "industry", builder field "page_builder_industry").
import { entryRoute } from "@/components/templates/EntryTemplate";
import IndustryBuilder from "@/components/major/IndustryBuilder";

const route = entryRoute("industry", IndustryBuilder);

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
