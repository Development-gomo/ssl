// /solutions/<slug> — single Service entry (CPT "service", builder field "page_builder_service").
import { entryRoute } from "@/components/templates/EntryTemplate";
import ServiceBuilder from "@/components/major/ServiceBuilder";

const route = entryRoute("service", ServiceBuilder);

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
