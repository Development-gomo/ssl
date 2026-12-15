// /destinations/<slug> — single Destination entry (CPT "destination", builder field "page_builder_destination").
import { entryRoute } from "@/components/templates/EntryTemplate";
import DestinationBuilder from "@/components/major/DestinationBuilder";

const route = entryRoute("destination", DestinationBuilder);

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
