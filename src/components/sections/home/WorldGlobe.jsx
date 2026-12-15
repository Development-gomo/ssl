"use client";
// Interactive globe (Figma "Globe (drag to rotate · hover regions)").
// Real country borders (world-atlas, Natural Earth 1:110m) on an orthographic projection in the
// 1440×1229 Figma canvas. Destination countries are filled by service type; each destination has
// a pin ("Globe tag") at its centre.
//
// Figma prototype:
//  - "Landing (zoomed in)": globe Ø1500 at x -30, y 100. Mouse enter → zooms out to Ø1129 at
//    x 156, y 100 (Smart Animate, ease in-out, 1.2 s); mouse leave → back to landing (1 s).
//  - Drag: steps through "Rotation=0°…345°" (15° apart, 0.12 s each). Here every drag step moves
//    a target angle and one continuous easing loop follows it, so a full 360° turn stays smooth.
//  - Tag hover (0.15 s ease-out): dot 10 → 12 px, white/#0B1620 → #2B85BB/white,
//    name pill fades in and slides up 12 px.
//
// Performance: the map is painted on a <canvas> (one draw call per frame, no DOM updates per
// country); pins and name pills are a light SVG/HTML layer on top, moved via refs.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const W = 1440;
const H = 1229;
// The drawing area overhangs the 1440 frame by EXT px left/right, so on screens wider than
// 1440px the globe edge is not cut off straight (the frame only clips top/bottom).
const EXT = 80;
const VW = W + 2 * EXT;
const LANDING = { r: 750, cx: 720, cy: 850 };
const ZOOMED_OUT = { r: 564.5, cx: 720.5, cy: 664.5 };
const START = [-17, -33]; // view centre 33°N 17°E, from the Figma tag positions
const STEP_DEG = 15;
const STEP_PX = 40; // canvas px of drag per 15° step
const FOLLOW = 0.16; // easing per 60 fps frame towards the target angle
const FILL = { road: "#2B85BB", sea: "#A9CDE3", liner: "#DCE6EE" };
const GRATICULE = geoGraticule10();
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function WorldGlobe({ destinations }) {
  const [countries, setCountries] = useState(null);
  const [hover, setHover] = useState(null);

  const canvasRef = useRef(null);
  const pinRefs = useRef(new Map());
  const labelRefs = useRef(new Map());
  const frame = useRef(0);
  const drag = useRef(null);
  // Animation state lives in a ref: no React renders while animating.
  const anim = useRef({
    lambda: START[0],
    phi: START[1],
    target: START[0],
    view: { ...LANDING },
    zoom: null, // { from, to, t0, duration }
    last: 0,
  });

  // Map data is loaded on the client only, so it stays out of the server HTML.
  useEffect(() => {
    let alive = true;
    import("world-atlas/countries-110m.json").then((mod) => {
      const world = mod.default || mod;
      if (alive) setCountries(feature(world, world.objects.countries).features);
    });
    return () => {
      alive = false;
    };
  }, []);

  const byCountry = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => d.mapIds.forEach((id) => !map.has(id) && map.set(id, d)));
    return map;
  }, [destinations]);

  // Pin position per destination = centre of all of its countries (computed once).
  const pins = useMemo(() => {
    if (!countries) return [];
    return destinations
      .map((d) => {
        const shapes = countries.filter((c) => d.mapIds.includes(Number(c.id)));
        return shapes.length ? { ...d, centre: geoCentroid({ type: "FeatureCollection", features: shapes }) } : null;
      })
      .filter(Boolean);
  }, [countries, destinations]);

  /** Draws the current animation state straight into the DOM. */
  const draw = useCallback(() => {
    const a = anim.current;
    const projection = geoOrthographic()
      .scale(a.view.r)
      .translate([a.view.cx, a.view.cy])
      .rotate([a.lambda, a.phi, 0])
      .clipAngle(90);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
      const k = canvas.width / VW;
      ctx.setTransform(k, 0, 0, k, EXT * k, 0);
      ctx.clearRect(-EXT, 0, VW, H);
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
      const a = anim.current;
      const dt = a.last ? Math.min(64, now - a.last) : 16.7;
      a.last = now;
      let busy = false;

      if (a.zoom) {
        const t = Math.min(1, (now - a.zoom.t0) / a.zoom.duration);
        const k = easeInOut(t);
        const { from, to } = a.zoom;
        a.view = { r: from.r + (to.r - from.r) * k, cx: from.cx + (to.cx - from.cx) * k, cy: from.cy + (to.cy - from.cy) * k };
        if (t >= 1) a.zoom = null;
        else busy = true;
      }

      const diff = a.target - a.lambda;
      if (Math.abs(diff) > 0.01) {
        a.lambda += diff * (1 - Math.pow(1 - FOLLOW, dt / 16.7));
        busy = true;
      } else {
        a.lambda = a.target;
      }

      drawRef.current();
      if (busy) frame.current = requestAnimationFrame(tickRef.current);
      else {
        frame.current = 0;
        a.last = 0;
      }
    };
  }, []);

  const kick = () => {
    if (!frame.current && tickRef.current) frame.current = requestAnimationFrame(tickRef.current);
  };

  // Canvas backing store follows the element size × devicePixelRatio.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      drawRef.current();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // First paint (and whenever the map data / destinations change).
  useEffect(() => {
    draw();
  }, [draw]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const zoomTo = (to, duration) => {
    const a = anim.current;
    a.zoom = { from: { ...a.view }, to, t0: performance.now(), duration };
    kick();
  };

  const onPointerEnter = (e) => {
    if (e.pointerType === "mouse") zoomTo(ZOOMED_OUT, 1200);
  };
  const onPointerLeave = (e) => {
    drag.current = null;
    if (e.pointerType !== "mouse") return;
    const a = anim.current;
    // Back to the landing view the short way round (no unwinding of full turns).
    a.target = START[0] + 360 * Math.round((a.lambda - START[0]) / 360);
    zoomTo(LANDING, 1000);
  };
  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, scale: VW / e.currentTarget.getBoundingClientRect().width };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.x) * d.scale;
    if (Math.abs(dx) < STEP_PX) return;
    const steps = Math.trunc(dx / STEP_PX);
    d.x += (steps * STEP_PX) / d.scale;
    anim.current.target += steps * STEP_DEG;
    kick();
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <>
      <canvas ref={canvasRef} className="absolute top-0 left-[-5.5556%] h-full w-[111.1111%]" aria-hidden="true" />
      <svg
        viewBox={`${-EXT} 0 ${VW} ${H}`}
        className="absolute top-0 left-[-5.5556%] h-full w-[111.1111%] cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label={destinations.map((d) => d.name).join(", ")}
      >
        {pins.map((p) => {
          const on = hover === p.id;
          return (
            <g
              key={p.id}
              ref={(el) => (el ? pinRefs.current.set(p.id, el) : pinRefs.current.delete(p.id))}
              onPointerEnter={() => setHover(p.id)}
              onPointerLeave={() => setHover(null)}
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

      {/* Name pills (HTML, so text is crisp and sized to its content) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {pins.map((p) => (
          <span
            key={p.id}
            ref={(el) => (el ? labelRefs.current.set(p.id, el) : labelRefs.current.delete(p.id))}
            className={`absolute rounded-md bg-ssl-ink px-3 py-[7px] text-[13px] leading-4 font-medium whitespace-nowrap text-white transition-[opacity,translate] duration-150 ease-out ${
              hover === p.id ? "-translate-x-1/2 translate-y-[calc(-100%-18px)] opacity-100" : "-translate-x-1/2 translate-y-[calc(-100%-6px)] opacity-0"
            }`}
          >
            {p.name}
          </span>
        ))}
      </div>
    </>
  );
}
