// ACF layout: markets_section ("We connect markets worldwide" + globe)
// Fields: title, drag_label, legend_road, legend_sea, legend_liner,
//         region_europe, region_asia, region_africa, region_americas (column headings)
// The list, the highlighted country borders and the pins come from the Destination CPT.
import { getDestinations } from "@/lib/entries";
import HomeMarketsGlobe from "./HomeMarketsGlobe";

/** Figma layout: Europe over two columns, Asia & Middle East, then Africa + Americas & Oceania. */
function toColumns(destinations, data) {
  const by = (region) => destinations.filter((d) => d.region === region);
  const europe = by("europe");
  const half = Math.ceil(europe.length / 2);
  return [
    [{ heading: data.region_europe, items: europe.slice(0, half) }],
    [{ heading: "", items: europe.slice(half) }],
    [{ heading: data.region_asia, items: by("asia") }],
    [
      { heading: data.region_africa, items: by("africa") },
      { heading: data.region_americas, items: by("americas") },
    ],
  ]
    .map((col) => col.filter((g) => g.items.length))
    .filter((col) => col.length);
}

export default async function HomeMarkets({ data }) {
  const destinations = await getDestinations();
  const legend = [
    ["road", data.legend_road],
    ["sea", data.legend_sea],
    ["liner", data.legend_liner],
  ].filter(([, label]) => label);

  return (
    <HomeMarketsGlobe
      title={data.title}
      destinations={destinations.filter((d) => d.mapIds?.length || d.pin)}
      dragLabel={data.drag_label}
      legend={legend}
      columns={toColumns(destinations, data)}
      afterCounter={data._prev === "counter_section"}
    />
  );
}
