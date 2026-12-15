// /customer-cases/<slug> — single Case entry (CPT "case", builder field "page_builder_case").
import { entryRoute } from "@/components/templates/EntryTemplate";
import CaseBuilder from "@/components/major/CaseBuilder";

const route = entryRoute("case", CaseBuilder);

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
