"use client";
// Interactive globe (Figma "Globe (drag to rotate · hover regions)").
// Real country borders (world-atlas, Natural Earth) on an orthographic projection in the
// 1440×1229 Figma canvas. Destination countries are filled by service type; each destination has
// a pin ("Globe tag") inside its own borders.
//
// Figma prototype:
//  - "Landing (zoomed in)": globe Ø1500 at x -30, y 100 on the 1440 frame, so it is cut off left
//    and right. On wider screens the globe grows with the window, so it is always cut the same way.
//    Mouse enter → zooms out to Ø1129 at x 156, y 100 (Smart Animate, ease in-out, 1.2 s);
//    mouse leave → back to landing (1 s).
//  - Drag (QA Dec 2026): free rotation in every direction (sideways, up/down, diagonally). The drag
//    moves target angles and one continuous easing loop follows them. The tilt stops short of the
//    poles so the globe never flips over.
//  - Tag hover (0.15 s ease-out): dot 10 → 12 px, white/#0B1620 → #2B85BB/white,
//    name pill fades in and slides up 12 px.
// Extra: hovering a name in the destination list turns the globe to it and opens its name pill;
// hovering anywhere inside a destination's borders opens its pill too. Destinations with a link:
// the pill, the pin and the country area are clickable.
//
// Performance: the map is painted on a <canvas> (one draw call per frame, no DOM updates per
// country); pins and name pills are a light SVG/HTML layer on top, moved via refs.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoArea, geoCentroid, geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { useRouter } from "next/navigation";
import SmartLink from "@/components/ui/SmartLink";

const W = 1440;
const H = 1229;
const LANDING_R = 750; // Figma landing globe: Ø1500, top edge at y 100
const LANDING_TOP = 100;
const ZOOMED_OUT = { r: 564.5, cx: 720.5, cy: 664.5 };
const START = [-17, -33]; // view centre 33°N 17°E, from the Figma tag positions
const EUROPE_Y = 631; // where Central Europe (50°N) sits in the Figma landing view, just above the panel
const PIN_Y = 600; // where a destination picked in the list is turned to (above the glass panel)
const MAX_TILT = 80; // degrees the view centre may move north/south while dragging
const FOLLOW = 0.16; // easing per 60 fps frame towards the target angles
const RESET_MS = 600; // after leaving the list, turn back to the landing view
// Turning to a destination (and back): ease in-out like the Figma globe zoom, 1 s + 3 ms per degree.
const TURN_MS = (deg) => Math.min(1800, 1000 + deg * 3);
const FILL = { road: "#2B85BB", sea: "#A9CDE3", liner: "#DCE6EE" };
const GRATICULE = geoGraticule10();
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const landingView = (s) => ({ r: LANDING_R * s, cx: W / 2, cy: LANDING_TOP + LANDING_R * s });
/** Landing tilt: keeps Europe at the Figma height when the globe is enlarged on wide screens. */
const startPhi = (s) => {
  const v = landingView(s);
  return -(50 - Math.asin((v.cy - EUROPE_Y) / v.r) * (180 / Math.PI));
};
/** Same angle as `deg`, the fewest degrees away from `from` (no unwinding of full turns). */
const nearest = (deg, from) => deg + 360 * Math.round((from - deg) / 360);

/** All polygons of a set of country features, each with its area. */
function polygonsOf(shapes) {
  return shapes.flatMap((f) => {
    const g = f.geometry;
    const list = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
    const polys = list.map((coordinates) => {
      const p = { type: "Polygon", coordinates };
      return { p, area: geoArea(p) };
    });
    // Drop far-off parts of a country (e.g. French Guiana for France): keep parts ≥ 15% of its largest.
    const max = Math.max(0, ...polys.map((x) => x.area));
    return polys.filter((x) => x.area >= max * 0.15);
  });
}

/** Pin [lon, lat] that always lies inside the destination's own borders. */
function pinFor(shapes) {
  const polys = polygonsOf(shapes);
  if (!polys.length) return null;
  const centre = geoCentroid({ type: "GeometryCollection", geometries: polys.map((x) => x.p) });
  if (polys.some((x) => geoContains(x.p, centre))) return centre;
  // Centre falls between the countries (e.g. Central Europe): use the nearest part's own centre.
  const max = Math.max(...polys.map((x) => x.area));
  const candidates = polys
    .filter((x) => x.area >= max * 0.25)
    .map((x) => geoCentroid(x.p))
    .sort((a, b) => geoDistance(a, centre) - geoDistance(b, centre));
  return candidates.find((c) => polys.some((x) => geoContains(x.p, c))) || candidates[0];
}

export default function WorldGlobe({ destinations, active, onActive }) {
  const [countries, setCountries] = useState(null);

  const canvasRef = useRef(null);
  const svgRef = useRef(null);
  const pinRefs = useRef(new Map());
  const labelRefs = useRef(new Map());
  const frame = useRef(0);
  const drag = useRef(null);
  const moved = useRef(false);
  const hoverPin = useRef(null);
  const hoverArea = useRef(null);
  const hoverLabel = useRef(null);
  const router = useRouter();
  const resetTimer = useRef(0);
  // Width of the drawing area in frame px (≥ 1440: it spans the whole window on wide screens).
  const layout = useRef({ lw: W, ox: 0 });
  // Animation state lives in a ref: no React renders while animating.
  const anim = useRef({
    lambda: START[0],
    phi: START[1],
    target: START[0],
    targetPhi: START[1],
    startPhi: START[1], // landing tilt for the current width (startPhi())
    view: landingView(1),
    zoom: null, // { from, to, t0, duration }
    over: false, // mouse over the globe (zoomed out)
    turned: false, // turned to a destination from the list
    turn: null, // timed turn { from, to, t0, duration } (list hover and the way back)
    last: 0,
  });

  // Map data is loaded on the client only, so it stays out of the server HTML. The detailed 50m map
  // is only loaded when a destination uses a country too small for the 110m map (e.g. Singapore).
  const allIds = useMemo(() => [...new Set(destinations.flatMap((d) => d.mapIds))], [destinations]);
  useEffect(() => {
    let alive = true;
    const toFeatures = (mod) => {
      const world = mod.default || mod;
      return feature(world, world.objects.countries).features;
    };
    import("world-atlas/countries-110m.json").then(async (mod) => {
      let list = toFeatures(mod);
      const have = new Set(list.map((c) => Number(c.id)));
      if (allIds.some((id) => !have.has(id))) list = toFeatures(await import("world-atlas/countries-50m.json"));
      if (alive) setCountries(list);
    });
    return () => {
      alive = false;
    };
  }, [allIds]);

  const byCountry = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => d.mapIds.forEach((id) => !map.has(id) && map.set(id, d)));
    return map;
  }, [destinations]);

  // Pin per destination (manual position, or inside its countries) + its shapes for hit testing.
  const pins = useMemo(() => {
    if (!countries) return [];
    return destinations
      .map((d) => {
        const shapes = countries.filter((c) => d.mapIds.includes(Number(c.id)));
        const centre = d.pin || pinFor(shapes);
        return centre ? { ...d, centre, shapes } : null;
      })
      .filter(Boolean);
  }, [countries, destinations]);
  const pinById = useMemo(() => new Map(pins.map((p) => [p.id, p])), [pins]);

  const projectionFor = (a) =>
    geoOrthographic().scale(a.view.r).translate([a.view.cx, a.view.cy]).rotate([a.lambda, a.phi, 0]).clipAngle(90);

  /** Draws the current animation state straight into the DOM. */
  const draw = useCallback(() => {
    const a = anim.current;
    const { lw, ox } = layout.current;
    const projection = projectionFor(a);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas.width) {
      const k = canvas.width / lw;
      ctx.setTransform(k, 0, 0, k, ox * k, 0);
      ctx.clearRect(-ox, 0, lw, H);
      const path = geoPath(projection, ctx);

      // sphere with soft radial light
      const g = ctx.createRadialGradient(a.view.cx - a.view.r * 0.1, a.view.cy - a.view.r * 0.3, 0, a.view.cx, a.view.cy, a.view.r * 1.1);
      g.addColorStop(0, "#F4F6F8");
      g.addColorStop(0.7, "#E7EBEE");
      g.addColorStop(1, "#D6DCE1");
      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.fillStyle = g;
      ctx.fill();

      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = "rgba(43,133,187,0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();

      countries?.forEach((c) => {
        const dest = byCountry.get(Number(c.id));
        ctx.beginPath();
        path(c);
        ctx.fillStyle = dest ? FILL[dest.type] || FILL.road : "#D9DEE3";
        ctx.fill();
        if (dest?.type === "liner") {
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = "#2B85BB";
          ctx.lineWidth = 1;
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 0.8;
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.strokeStyle = "rgba(43,133,187,0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const facing = [-a.lambda, -a.phi];
    pins.forEach((p) => {
      const g = pinRefs.current.get(p.id);
      const label = labelRefs.current.get(p.id);
      const visible = geoDistance(p.centre, facing) < Math.PI / 2 - 0.08;
      const [x, y] = projection(p.centre);
      if (g) {
        g.style.display = visible ? "" : "none";
        g.setAttribute("transform", `translate(${x} ${y})`);
      }
      if (label) {
        label.style.display = visible ? "" : "none";
        label.style.left = `${(x / W) * 100}%`;
        label.style.top = `${(y / H) * 100}%`;
      }
    });
  }, [byCountry, countries, pins]);

  /** One rAF loop for zoom + rotation; stops itself when everything has settled. */
  const drawRef = useRef(draw);
  const tickRef = useRef(null);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);
  useEffect(() => {
    tickRef.current = (now) => {
      frame.current = 0;
      const a = anim.current;
      const dt = a.last ? Math.min(64, now - a.last) : 16.7;
      a.last = now;
      let busy = false;

      if (a.zoom) {
        a.zoom.t0 ??= now;
        const t = Math.min(1, (now - a.zoom.t0) / a.zoom.duration);
        const k = easeInOut(t);
        const { from, to } = a.zoom;
        a.view = { r: from.r + (to.r - from.r) * k, cx: from.cx + (to.cx - from.cx) * k, cy: from.cy + (to.cy - from.cy) * k };
        if (t >= 1) a.zoom = null;
        else busy = true;
      }

      if (a.turn) {
        a.turn.t0 ??= now;
        const t = Math.min(1, (now - a.turn.t0) / a.turn.duration);
        const k = easeInOut(t);
        const { from, to } = a.turn;
        a.lambda = a.target = from.lambda + (to.lambda - from.lambda) * k;
        a.phi = a.targetPhi = from.phi + (to.phi - from.phi) * k;
        if (t >= 1) a.turn = null;
        else busy = true;
      }

      const step = 1 - Math.pow(1 - FOLLOW, dt / 16.7);
      for (const [key, target] of [["lambda", "target"], ["phi", "targetPhi"]]) {
        const diff = a[target] - a[key];
        if (Math.abs(diff) > 0.01) {
          a[key] += diff * step;
          busy = true;
        } else {
          a[key] = a[target];
        }
      }

      try {
        drawRef.current();
      } catch (err) {
        // A failed frame must never stop the loop (that froze the globe until a page refresh).
        if (process.env.NODE_ENV !== "production") console.error(err);
      }
      if (busy) frame.current = requestAnimationFrame(tickRef.current);
      else a.last = 0;
    };
  }, []);

  const kick = useCallback(() => {
    if (!frame.current && tickRef.current) frame.current = requestAnimationFrame(tickRef.current);
  }, []);

  // Drawing area: the 1440 frame, widened to the whole window on screens wider than the frame.
  // The canvas backing store follows its size × devicePixelRatio.
  useEffect(() => {
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    const stage = canvas?.parentElement;
    if (!canvas || !svg || !stage) return;
    const resize = () => {
      const stageW = stage.clientWidth || W;
      const winW = Math.max(stageW, document.documentElement.clientWidth);
      const lw = (W * winW) / stageW;
      const ox = (lw - W) / 2;
      layout.current = { lw, ox };
      const pos = { left: `${(-ox / W) * 100}%`, width: `${(lw / W) * 100}%` };
      Object.assign(canvas.style, pos);
      Object.assign(svg.style, pos);
      svg.setAttribute("viewBox", `${-ox} 0 ${lw} ${H}`);

      const a = anim.current;
      a.startPhi = startPhi(lw / W);
      if (!a.over && !a.zoom) a.view = landingView(lw / W);
      if (!a.over && !a.turned) a.phi = a.targetPhi = a.startPhi;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      drawRef.current();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    window.addEventListener("resize", resize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  // First paint (and whenever the map data / destinations change).
  useEffect(() => {
    draw();
  }, [draw]);
  // Background tabs pause requestAnimationFrame: drop the pending frame and redraw when the
  // tab is shown again, so the globe never waits on a frame that will not come.
  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) return;
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      anim.current.last = 0;
      kick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      clearTimeout(resetTimer.current);
    };
  }, [kick]);

  /** Smooth, timed turn of the globe (the follow loop is only for dragging). */
  const turnTo = useCallback((lambda, phi) => {
    const a = anim.current;
    const to = { lambda: nearest(lambda, a.lambda), phi };
    const deg = Math.hypot(to.lambda - a.lambda, to.phi - a.phi);
    if (deg < 0.05) return;
    a.turn = { from: { lambda: a.lambda, phi: a.phi }, to, t0: null, duration: TURN_MS(deg) };
    kick();
  }, [kick]);

  const zoomTo = (to, duration) => {
    const a = anim.current;
    a.zoom = { from: { ...a.view }, to, t0: null, duration }; // t0 is set on the first frame
    kick();
  };

  // List hover → turn the globe so the destination sits on the front, above the glass panel.
  useEffect(() => {
    const a = anim.current;
    if (active?.from === "list") {
      clearTimeout(resetTimer.current);
      const p = pinById.get(active.id);
      if (!p) return;
      const [lon, lat] = p.centre;
      const v = a.zoom?.to || a.view;
      const lift = Math.asin(Math.max(-1, Math.min(1, (v.cy - PIN_Y) / v.r))) * (180 / Math.PI);
      const centreLat = Math.max(-60, Math.min(70, lat - lift));
      a.turned = true;
      turnTo(-lon, -centreLat);
    } else if (!active && a.turned) {
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => {
        a.turned = false;
        turnTo(START[0], a.startPhi);
      }, RESET_MS);
    }
  }, [active, pinById, turnTo]);

  const report = () => {
    const id = hoverLabel.current ?? hoverPin.current ?? hoverArea.current;
    // Hand cursor over a destination that links somewhere, grab cursor elsewhere.
    if (svgRef.current) svgRef.current.style.cursor = id != null && pinById.get(id)?.link ? "pointer" : "";
    onActive?.(id, "globe");
  };

  /** Destination whose borders are under the pointer (none while dragging). */
  const hitTest = (e) => {
    const svg = svgRef.current;
    if (!svg || drag.current) return;
    const rect = svg.getBoundingClientRect();
    const { lw, ox } = layout.current;
    const x = ((e.clientX - rect.left) * lw) / rect.width - ox;
    const y = ((e.clientY - rect.top) * H) / rect.height;
    const a = anim.current;
    let id = null;
    if (Math.hypot(x - a.view.cx, y - a.view.cy) < a.view.r) {
      const point = projectionFor(a).invert([x, y]);
      if (point) id = pins.find((p) => p.shapes.some((s) => geoContains(s, point)))?.id ?? null;
    }
    if (id !== hoverArea.current) {
      hoverArea.current = id;
      report();
    }
  };

  const onPointerEnter = (e) => {
    if (e.pointerType !== "mouse") return;
    anim.current.over = true;
    zoomTo(ZOOMED_OUT, 1200);
  };
  const onPointerLeave = (e) => {
    drag.current = null;
    hoverPin.current = hoverArea.current = hoverLabel.current = null;
    report();
    if (e.pointerType !== "mouse") return;
    const a = anim.current;
    a.over = false;
    // Back to the landing view the short way round.
    a.turned = false;
    turnTo(START[0], a.startPhi);
    zoomTo(landingView(layout.current.lw / W), 1000);
  };
  const onPointerDown = (e) => {
    const a = anim.current;
    a.turn = null;
    a.target = a.lambda;
    a.targetPhi = a.phi;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
      scale: layout.current.lw / e.currentTarget.getBoundingClientRect().width,
    };
    moved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return hitTest(e);
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 5) moved.current = true;
    const a = anim.current;
    // The surface under the pointer follows it: 1 px of drag = 1 px along the globe's face.
    const degPerPx = (180 / Math.PI / a.view.r) * d.scale;
    a.target += (e.clientX - d.x) * degPerPx;
    a.targetPhi = Math.max(-MAX_TILT, Math.min(MAX_TILT, a.targetPhi - (e.clientY - d.y) * degPerPx));
    d.x = e.clientX;
    d.y = e.clientY;
    kick();
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  // Click (not a drag) on a pin or inside a destination's borders → its page.
  const onClick = () => {
    if (moved.current) return;
    const id = hoverPin.current ?? hoverArea.current;
    const link = id != null ? pinById.get(id)?.link : null;
    if (!link) return;
    if (link.target === "_blank") window.open(link.href, "_blank", "noopener,noreferrer");
    else if (/^(https?:)?\/\//.test(link.href) || /^(mailto|tel):/.test(link.href)) window.location.assign(link.href);
    else router.push(link.href);
  };

  const hover = active?.id ?? null;

  return (
    // Enter/leave on the wrapper: moving from a pin onto its name pill does not count as leaving the globe.
    <div className="absolute inset-0" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      {/* Fades out at the bottom, so the globe never ends in a straight line next to the panel. */}
      <canvas ref={canvasRef} className="absolute top-0 left-0 h-full w-full [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]" aria-hidden="true" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="absolute top-0 left-0 h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
        onClick={onClick}
        role="img"
        aria-label={destinations.map((d) => d.name).join(", ")}
      >
        {pins.map((p) => {
          const on = hover === p.id;
          return (
            <g
              key={p.id}
              ref={(el) => (el ? pinRefs.current.set(p.id, el) : pinRefs.current.delete(p.id))}
              onPointerEnter={() => {
                hoverPin.current = p.id;
                report();
              }}
              onPointerLeave={() => {
                hoverPin.current = null;
                report();
              }}
            >
              {/* 36 px hit area, as the Figma tag */}
              <circle r="18" fill="white" fillOpacity="0.01" />
              <circle
                r="5"
                strokeWidth="2"
                className={`origin-center transition-[scale,fill,stroke] duration-150 ease-out [transform-box:fill-box] ${on ? "scale-120 fill-ssl-blue stroke-white" : "fill-white stroke-ssl-ink"}`}
              />
            </g>
          );
        })}
      </svg>

      {/* Name pills (HTML, so text is crisp and sized to its content). With a link the open pill is clickable. */}
      <div className="pointer-events-none absolute inset-0">
        {pins.map((p) => {
          const open = hover === p.id;
          const cls = `absolute z-[1] rounded-md bg-ssl-ink px-3 py-[7px] text-[13px] leading-4 font-medium whitespace-nowrap text-white transition-[opacity,translate] duration-150 ease-out ${
            open ? "-translate-x-1/2 translate-y-[calc(-100%-18px)] opacity-100" : "-translate-x-1/2 translate-y-[calc(-100%-6px)] opacity-0"
          }`;
          const ref = (el) => (el ? labelRefs.current.set(p.id, el) : labelRefs.current.delete(p.id));
          if (!p.link) {
            return (
              <span key={p.id} ref={ref} className={cls} aria-hidden="true">
                {p.name}
              </span>
            );
          }
          return (
            <SmartLink
              key={p.id}
              ref={ref}
              {...p.link}
              tabIndex={-1}
              aria-hidden={!open}
              className={`${cls} hover:no-underline ${open ? "pointer-events-auto" : ""}`}
              onPointerEnter={() => {
                hoverLabel.current = p.id;
                report();
              }}
              onPointerLeave={() => {
                hoverLabel.current = null;
                report();
              }}
            >
              {p.name}
            </SmartLink>
          );
        })}
      </div>
    </div>
  );
}
