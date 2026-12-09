// The line-drawing view: one State, the same votes, many ways to draw the seats.
// Route: #draw-<key>. It reads draw-<key>.json and draw-<key>.topo.json (the data build makes them).
// "#draw-sample" reads invented sample data from outside site/ (never published); the view then says so on its face.
// Every side is drawn by the same code with the same size, order and weight. No number is made here except sums of the file's votes.
(function () {
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nf = new Intl.NumberFormat("en-IN"), tokens = () => location.hash.replace(/^#/, "").split("-").filter(Boolean);
const STILL = () => tokens().includes("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const tint = (c, t) => d3.interpolateLab("#F6F7F3", c)(t);
const CSS = `
#draw{position:fixed;inset:0;z-index:20;display:none;grid-template-columns:minmax(0,1fr) 388px;background:var(--paper)}
#draw.on{display:grid}
#draw .stage{position:relative;min-width:0;overflow:hidden}
#dmap{display:block;width:100%;height:100%}
#draw .blk{fill:transparent;stroke:none}
#draw .seatf{stroke:none;pointer-events:none}
#draw .dot{stroke:#FBFCFA;stroke-width:1;pointer-events:none}
#draw .hair{fill:none;stroke:#FBFCFA;stroke-opacity:.55;stroke-width:.6;pointer-events:none}
#draw .lines{fill:none;stroke:var(--ink);stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
#draw .ghost{fill:none;stroke:var(--ink);stroke-opacity:.26;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#draw .snm{font-family:var(--body);font-size:10.5px;font-weight:650;font-stretch:108%;letter-spacing:.09em;text-transform:uppercase;text-anchor:middle;fill:var(--ink);fill-opacity:.72;stroke:#FBFCFA;stroke-opacity:.9;stroke-width:3.4px;stroke-linejoin:round;paint-order:stroke;pointer-events:none}
#draw #dnames.on .snm{fill-opacity:.9}
#draw .rim{fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round;pointer-events:none}
#draw .shade{fill:none;stroke:#C9D3CF;stroke-width:9;stroke-linejoin:round;pointer-events:none}
#draw .dm{position:absolute;left:28px;top:22px;max-width:330px;pointer-events:none}
#draw .dm small{display:block;font-size:12px;font-stretch:112%;font-weight:600;letter-spacing:.2em;text-transform:uppercase;margin:0 0 8px 2px}
#draw .dm h1{font-size:50px;line-height:.86;margin:0}
#draw .dm p{margin:11px 0 0 2px;font-size:15px;line-height:1.26;font-weight:450;max-width:290px;text-wrap:balance}
#draw .dkey{list-style:none;margin:16px 0 0 2px;padding:9px 0 0;border-top:1px solid var(--ink);max-width:256px;display:grid;gap:7px}
#draw .dkey li{display:grid;grid-template-columns:26px 1fr;gap:9px;align-items:start;font-size:12px;line-height:1.28;color:var(--ink-2)}
#draw .dkey svg{display:block;width:26px;height:15px;margin-top:1px}
#draw .dkey b{color:var(--ink);font-weight:650}
#draw .dm p.hyp{margin:9px 0 0 2px;padding-top:8px;border-top:1px solid var(--rule);max-width:256px;font-size:11.5px;line-height:1.3;font-weight:450;color:var(--ink-2);text-wrap:wrap}
#draw .dm p.hyp b{display:block;color:var(--ink);font-weight:650}
#draw .dm p.nat{border-top:0;border-left:2px solid var(--ink);padding:1px 0 1px 9px;margin-top:10px;color:var(--ink);font-size:11.5px;line-height:1.27}
#draw .dm p[hidden]{display:none}
#draw .rail .scroll{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent);padding-bottom:22px}
#draw .back{position:absolute;right:16px;top:14px;border:1px solid var(--ink);border-radius:999px;background:var(--sheet);padding:5px 13px 4px;font-size:13px;font-weight:550;cursor:pointer}
#draw .stub{display:inline-block;background:var(--ink);color:var(--sheet);border-radius:3px;padding:4px 8px 3px;font-size:10.5px;font-stretch:108%;font-weight:650;letter-spacing:.16em;text-transform:uppercase;margin:0 0 10px 2px}
#draw .stub[hidden]{display:none}
#draw .film{position:static;display:grid;gap:6px 7px;align-items:stretch;max-width:100%;min-width:0;margin-top:7px}
#draw .film button{min-width:0;border:1px solid var(--rule);background:var(--sheet);border-radius:7px;padding:5px 5px 5px;cursor:pointer;text-align:left;transition:border-color .15s,transform .15s}
#draw .film button:hover{border-color:var(--ink-3);transform:translateY(-2px)}
#draw .film button[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
#draw .film svg{display:block;width:100%;height:auto}
#draw .film .c{display:block;font-size:10.5px;font-weight:600;font-stretch:90%;line-height:1.1;margin-top:4px;overflow-wrap:anywhere}
#draw .film.two .c{min-height:2.2em}
#draw .film .t{display:flex;gap:4px;font:500 11px/1 var(--mono);margin-top:4px}
#draw .film .t .k{display:none}
#draw .film .t .oc{font:400 9.5px/1.1 var(--mono);color:var(--ink-2);flex:0 0 100%}
#draw .film .t:has(.oc){flex-wrap:wrap;row-gap:2px}
#draw .film .cap{display:block;font:600 10px/1 var(--body);font-stretch:108%;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-bottom:1px solid var(--ink-3);padding:0 0 5px;grid-row:1;align-self:end}
#draw .acts button{border:1px solid var(--ink-3);background:#fff;border-radius:8px;padding:6px 9px 5px;font-size:13px;font-weight:550;cursor:pointer;text-align:left;line-height:1.15}
#draw .lab{font-size:11.5px;color:var(--ink-2);margin:9px 0 0}
#draw .dcred{margin:10px 0 0;font-size:11.5px;line-height:1.3;color:var(--ink-2)}
#draw .dcred p{margin:0}#draw .dcred p+p{margin-top:5px}
#draw h2.lt{font-size:26px;line-height:1.05;margin:18px 0 3px}
#draw .each{margin:0;font-size:12.5px;color:var(--ink-2)}
#draw .nat1{margin:9px 0 0;padding:1px 0 1px 9px;border-left:2px solid var(--ink);font-size:12.5px;line-height:1.3}
#draw .filmh{margin-top:14px}
#draw .fold{margin-top:0}
#draw .fold>p{margin:4px 0 10px;color:var(--ink-2)}
#draw .now{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:9px 0 0;border-top:1px solid var(--ink);padding-top:7px}
#draw .now b{font-family:var(--display);font-stretch:82%;font-weight:750;font-size:22px;line-height:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#draw .acts{display:flex;gap:6px;flex:none}
#draw .acts button{padding:4px 9px 3px;font-size:12.5px;white-space:nowrap}
#draw .side{display:grid;grid-template-columns:10px 92px minmax(0,1fr) 54px;gap:0 8px;align-items:center;padding:3px 0 2px;border-top:1px solid var(--rule)}
#draw .side.df{grid-template-columns:10px 92px minmax(0,1fr) 82px}
#draw .side .chip{align-self:start;margin-top:5px;grid-column:1;grid-row:1}
#draw .side .hd{grid-column:2/5;grid-row:1;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 7px;padding-top:2px}
#draw .side .vw{grid-column:2;grid-row:2}
#draw .side svg{grid-column:3;grid-row:2}
#draw .side .cw{grid-column:4;grid-row:2}
#draw .side .nm{font-weight:650;font-stretch:90%;font-size:13.5px;line-height:1.15}
#draw .side .fl{font-size:12px;line-height:1.2;color:var(--ink-2)}
#draw .rail .pcn{color:var(--ink-3);margin-top:6px}
#draw .side .n{display:block;font-family:var(--display);font-stretch:82%;font-weight:750;font-size:24px;line-height:1;text-align:right;font-variant-numeric:tabular-nums}
#draw .side .d{display:block;font:400 10px/1.15 var(--mono);color:var(--ink-2);text-align:right;margin-top:2px}
#draw .side .nt{grid-column:2/5;grid-row:3;font-size:11px;line-height:1.25;color:var(--ink-2);margin:1px 0 2px}
#draw .side .of{grid-column:2/5;grid-row:4;font-size:12px;line-height:1.25;color:var(--ink);margin:1px 0 3px}
#draw .side .wt{grid-column:2/5;grid-row:5;font-size:12.5px;line-height:1.3;color:var(--ink);margin:2px 0 4px}
#draw .wtc{margin:8px 0 0;padding:8px 10px;border-left:3px solid var(--ink);background:var(--sheet);font-size:12.5px;line-height:1.35}
#draw .wtc p{margin:0}#draw .wtc p+p{margin-top:4px}
#draw .side .vs{display:block;font:400 10px/1.2 var(--mono);color:var(--ink-2);margin-top:1px}
#draw .side svg{display:block;width:100%;height:43px;overflow:visible}
#draw .side svg text{font:400 9.5px/1 var(--mono);fill:var(--ink-2)}
#draw .axis{display:grid;grid-template-columns:10px 92px minmax(0,1fr) 54px;gap:0 8px;font:400 9.5px/1 var(--mono);color:var(--ink-3);padding:5px 0 0;border-top:1px solid var(--rule)}
#draw .lim{font-size:12px;line-height:1.32;color:var(--ink-2);margin:6px 0 0;padding-left:16px}
#draw .tipd{position:absolute;pointer-events:none;background:var(--ink);color:#F6F7F4;border-radius:6px;padding:7px 10px 6px;font-size:12px;line-height:1.3;opacity:0;transition:opacity .12s;z-index:5;min-width:140px}
#draw .tipd.on{opacity:1}
#draw .tipd b{display:block;font-size:13.5px}
#draw .tipd span{display:flex;justify-content:space-between;gap:14px;font:400 11px/1.4 var(--mono)}
@media (max-width:860px){#draw{position:absolute;display:none;grid-template-columns:1fr;height:auto}#draw.on{display:block}#draw .stage{height:min(440px,105vw);aspect-ratio:auto}#draw .dm{display:none}#draw .film{overflow-x:auto;padding-right:16px;margin-right:-18px}
  /* phones (row 286): text 14 px or more, 44 px targets; each side's bars get the full width under its name */
  #draw .lab,#draw .sub,#draw .dcred,#draw .each,#draw .nat1,#draw .side .vs,#draw .side .nt,#draw .side .d,#draw .lim,#draw .crumb,#draw .film .cap{font-size:14px}
  #draw .side,#draw .side.df{grid-template-columns:10px minmax(0,1fr) auto;padding:6px 0 4px}
  #draw .side .hd{grid-column:2;grid-row:1;padding-top:0} #draw .side .vw{grid-column:2;grid-row:2} #draw .side .cw{grid-column:3;grid-row:1/3;align-self:start}
  #draw .side svg{grid-column:1/-1;grid-row:3;height:50px;margin-top:4px}
  #draw .side .fl{font-size:14px}
  #draw .side svg text{font-size:14px}
  #draw .side .nt{grid-column:1/-1;grid-row:4}
  #draw .side .of{grid-column:1/-1;grid-row:5;font-size:14px}
  #draw .side .wt{grid-column:1/-1;grid-row:6;font-size:14px}
  #draw .wtc{font-size:14px}
  #draw .lab{white-space:normal!important}
  #dkick,#dback,#draw .dm p.hyp,#dnat,#draw .side .nm,#draw .sub,#draw .film .c,#draw .film .t{font-size:14px!important}
  #draw .film{grid-auto-columns:128px}
  /* the count of seats for each side, one row a side with its short name: no reading by colour alone */
  #draw .film .t{display:grid;gap:2px 0;margin-top:6px;padding-top:5px;border-top:1px solid var(--rule);font:500 14px/1.25 var(--body)}
  #draw .film .t .tr{display:flex;justify-content:space-between;align-items:baseline;gap:6px;color:var(--ink)!important;font-weight:650;font-variant-numeric:tabular-nums}
  #draw .film .t .oc{font:450 14px/1.2 var(--body);color:var(--ink-2)}
  #draw .film .t .k{display:flex;align-items:baseline;gap:5px;min-width:0;font-style:normal;font-weight:450;font-stretch:90%;color:var(--ink-2);overflow-wrap:anywhere}
  #draw .film .t .k::before{content:"";flex:none;width:8px;height:8px;border-radius:2px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(20,32,43,.18)}

  #draw .axis{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:14px}
  #draw .axis span:empty{display:none}
  #draw .acts button,#dback{min-height:44px;font-size:14px}
  #draw .crumb button{min-height:44px;display:inline-flex;align-items:center}
}
@media (max-height:690px){#draw .dm p#ddeck{display:none}}
`;
let root, D, topo, G, N, S, feats, W, H, path, cur = { kind: "today", i: 0 }, timer = null, seatCache = new Map();

function shell() {
  if (root) return;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));
  root = document.createElement("div"); root.id = "draw";
  root.innerHTML = `<main class="stage" id="dstage"><svg id="dmap" role="img" aria-label="Map of the State's building blocks and the seat lines of the chosen map"><defs id="ddefs"></defs>
      <path class="shade" id="dshade"/><g id="dedges"></g><path class="hair" id="dhair"/><path class="ghost" id="dghost"/><path class="lines" id="dlines"/><path class="rim" id="drim"/><g id="ddots"></g><g id="dnames"></g><g id="dblocks"></g></svg>
      <header class="dm"><span class="stub" id="dstub" hidden>Sample data · not a result</span><small id="dkick"></small><h1>Same votes, different lines</h1><p id="ddeck"></p>
        <ul class="dkey" id="dkey"></ul><p class="hyp"><b>Hypothetical; not a prediction; not a proposal.</b>Segment shapes: community data (DataMeet), fitted to the State's Survey of India boundary; approximate. This page is independent work; it is not from the Election Commission of India, the Delimitation Commission or any government body.</p><p class="hyp nat" id="dnat" hidden></p></header>
      <button type="button" class="back" id="dback">← India</button><div class="tipd" id="dtip"></div></main>
    <aside class="rail"><div class="scroll" id="dpanel" style="padding-top:2px"></div></aside>`;
  document.body.appendChild(root);
  $("#dback").onclick = up;
  addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("on") && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); up(); } });
  $("#dpanel").addEventListener("click", onClick);
  let rz; addEventListener("resize", () => { if (!root.classList.contains("on") || !D) return; clearTimeout(rz); rz = setTimeout(() => { layout(); show(true); }, 120); });
}
// one step up: to the State's page (the page under this view is already there), or to India for the sample
function up() { stop(); location.hash = D && !D.stub && /^[SU]\d\d$/.test(D.state.code || "") ? D.state.code : "india"; }
const plan = c => c.kind === "today" ? D.plans.today : c.kind === "best" ? D.plans.best[c.i] : D.plans.neutral[c.i];
const pid = c => c.kind + ":" + c.i;
/* plans.best has one plan for each side WITHOUT the pooled OTHERS row, in the sides' order: RS[k] is the side of best plan k */
let RS = [];
const bestOf = j => RS.indexOf(j);
// seats of a plan: per seat the vote sums, the leading side and the merged shape
function seatsOf(c) {
  const k = pid(c); if (seatCache.has(k)) return seatCache.get(k);
  const p = plan(c), n = p.n_seats || N, sums = d3.range(n).map(() => D.sides.map(() => 0)), members = d3.range(n).map(() => []);   // today's map may have fewer seats than the drawn maps
  p.assign.forEach((s, i) => { if (G[i]) members[s].push(G[i]); D.blocks[i].votes.forEach((v, j) => { sums[s][j] += v; }); });
  const mine = sums.map(v => d3.maxIndex(v)), lead = p.lead || mine, won = D.sides.map((_, j) => lead.filter(l => l === j).length);   // leaders as the file gives them (OTHERS pools several sides, so its column is not one side's votes)
  if (p.won && !D.sides.some(x => x.key === "OTHERS") && p.won.join() !== D.sides.map((_, j) => mine.filter(l => l === j).length).join()) console.warn("draw: the file's seat count differs from the sum of its block votes", pid(c), p.won, won);
  const r = { lead, won: p.won || won, shapes: members.map(m => topojson.merge(topo, m)), assign: p.assign, n };
  seatCache.set(k, r); return r;
}
function layout() {
  const big = matchMedia("(min-width:861px)").matches; $("#dkick").style.paddingRight = big ? "" : $("#dback").offsetWidth + 10 + "px";
  const sg = $("#dstage");
  sg.style.aspectRatio = big ? "" : "auto"; sg.style.height = big ? "" : Math.round(Math.min(440, sg.getBoundingClientRect().width * 1.05)) + "px";
  const r = sg.getBoundingClientRect(); W = r.width; H = r.height;
  const wide = W > 700 && big, fc = { type: "FeatureCollection", features: feats };
  d3.select("#dmap").attr("viewBox", [0, 0, W, H]);
  path = d3.geoPath(d3.geoIdentity().reflectY(true).fitExtent([[wide ? Math.min(300, W * .33) : 14, wide ? 30 : 60], [W - (wide ? 44 : 14), H - (wide ? 30 : 14)]], fc));
  const lead = b => { const v = b.votes, i = b.lead != null ? b.lead : d3.maxIndex(v), tot = d3.sum(v) + (b.other || 0), second = d3.max(v.filter((_, j) => j !== i)); return { i, m: 100 * (v[i] - second) / tot }; };
  const rr = Math.max(2.2, Math.min(4.6, Math.sqrt(path.area(fc) / feats.length) * 0.17));
  const cen = feats.map(f => path.centroid(f)), near = cen.map((c, i) => d3.min(cen, (q, j) => j === i ? Infinity : Math.hypot(c[0] - q[0], c[1] - q[1])));   // small city blocks sit close: their dots shrink so no two overlap
  d3.select("#ddots").selectAll("circle").data(feats).join("circle").attr("class", "dot").attr("r", (f, i) => Math.max(1.3, Math.min(rr, near[i] * 0.46))).attr("stroke-width", (f, i) => Math.min(rr, near[i] * 0.46) < 2.4 ? 0.45 : 1)
    .attr("cx", (f, i) => cen[i][0]).attr("cy", (f, i) => cen[i][1]).attr("fill", (f, i) => D.sides[lead(D.blocks[i]).i].colour);
  d3.select("#dblocks").selectAll("path").data(feats).join("path").attr("class", "blk").attr("d", path)
    .on("pointermove pointerdown", (e, f) => tip(e, feats.indexOf(f))).on("pointerleave", e => { if (e.pointerType === "mouse") $("#dtip").classList.remove("on"); });   /* a tap on a phone opens the tip and leaves it open; a tap off the map closes it */
  if (!layout.tapOff) { layout.tapOff = true; $("#dstage").addEventListener("pointerdown", e => { if (!(e.target.classList && e.target.classList.contains("blk"))) $("#dtip").classList.remove("on"); }); }
  setD($("#dhair"), path(topojson.mesh(topo, topo.objects.blocks, (a, b) => a !== b)));
  { const ta = D.plans.today.assign; setD($("#dghost"), path(topojson.mesh(topo, topo.objects.blocks, (a, b) => a !== b && ta[a.i] !== ta[b.i]))); /* empty when today has one seat (a one-seat State drawn with 2) */ }
  { // names of today's seats, from the file. A name is shown only where its measured box fits inside its seat's drawn box and
    // touches no name already placed (larger seats are placed first); every other seat's name is in the tip when its ground is tapped.
    const ta = D.plans.today.assign, gs = topo.objects.blocks.geometries, nm = [], fs = W > 700 ? 10.5 : 14, g = d3.select("#dnames");   /* phones: 14 px (row 286) */
    g.selectAll("text").remove();
    if (D.blocks.every(b => b.seat_today)) {
      const probe = g.append("text").attr("class", "snm").style("font-size", fs + "px");
      const seatsT = d3.range((d3.max(ta) || 0) + 1).map(k => { const mem = gs.filter(q => ta[q.i] === k); if (!mem.length) return null;
        const shape = topojson.merge(topo, mem), name = D.blocks[mem[0].i].seat_today; probe.text(name);
        return { name, shape, box: path.bounds(shape), c: path.centroid(shape), area: path.area(shape), hw: probe.node().getBBox().width / 2 + 2, hh: fs * .62 }; }).filter(Boolean);
      probe.remove();
      seatsT.sort((a, b) => b.area - a.area).forEach(s => { const [[bx0, by0], [bx1, by1]] = s.box;
        if (2 * s.hw > bx1 - bx0 || 2 * s.hh > by1 - by0) return;                                  // the name is wider or taller than its seat
        const inside = (x, y) => x - s.hw >= bx0 && x + s.hw <= bx1 && y - s.hh >= by0 && y + s.hh <= by1 && x - s.hw >= 2 && x + s.hw <= W - 2;
        const clear = (x, y) => nm.every(o => Math.abs(o.x - x) >= s.hw + o.hw + 3 || Math.abs(o.yc - y) >= s.hh + o.hh + 2);
        const cost = (x, y) => 100 * cen.filter(q => Math.abs(q[0] - x) < s.hw + rr && Math.abs(q[1] - y) < s.hh + rr).length + Math.abs(y - s.c[1]) + .7 * Math.abs(x - s.c[0]);
        const best = d3.least(d3.cross(d3.range(-30, 31, 6), d3.range(-24, 25, 2)).map(q => [s.c[0] + q[0], s.c[1] + q[1]]).filter(q => inside(q[0], q[1]) && clear(q[0], q[1])), q => cost(q[0], q[1]));
        if (best) nm.push({ name: s.name, hw: s.hw, hh: s.hh, x: best[0], yc: best[1], y: best[1] + fs * .35 }); });
    }
    g.selectAll("text").data(nm).join("text").attr("class", "snm").attr("x", d => d.x).attr("y", d => d.y).style("font-size", fs + "px").text(d => d.name);
    g.node().dataset.shown = nm.length;
  }
  const rim = path(topojson.mesh(topo, topo.objects.blocks, (a, b) => a === b)); $("#drim").setAttribute("d", rim); $("#dshade").setAttribute("d", rim);
}
function tip(e, i) {
  const b = D.blocks[i], t = $("#dtip"), tot = d3.sum(b.votes) + (b.other || 0), r = $("#dstage").getBoundingClientRect();
  t.innerHTML = `<b>${esc(b.name)}</b>` + (b.seat_today ? `<span style="color:#B9C2C9"><i>today's seat</i>${esc(b.seat_today)}</span>` : "") + D.sides.map((s, j) => `<span><i>${esc(s.label)}</i>${(100 * b.votes[j] / tot).toFixed(1)}%</span>`).join("") + `<span style="color:#B9C2C9"><i>electors</i>${nf.format(b.electors)}</span>`;
  let x = e.clientX - r.left + 14, y = e.clientY - r.top + 14; if (x + 170 > W) x -= 190; if (y + 110 > H) y -= 120;
  t.style.left = x + "px"; t.style.top = y + "px"; t.classList.add("on");
}
// the stage: seats edged in the colour of the side that leads them (atlas edging), ink lines between seats
function stage(instant) {
  const s = seatsOf(cur), still = STILL() || instant, id = "e" + Date.now() % 1e7;
  const old = d3.select("#dedges").selectAll("g.set");
  const g = d3.select("#dedges").append("g").attr("class", "set");
  g.selectAll("path").data(s.shapes).join("path").attr("class", "seatf").attr("d", path).attr("fill", (d, i) => tint(D.sides[s.lead[i]].colour, 0.4));
  const mesh = topojson.mesh(topo, topo.objects.blocks, (a, b) => a !== b && s.assign[a.i] !== s.assign[b.i]), ln = $("#dlines");
  setD(ln, path(mesh)); $("#dghost").style.display = cur.kind === "today" ? "none" : ""; $("#dnames").classList.toggle("on", cur.kind === "today");
  if (still) { old.remove(); ln.style.strokeDasharray = ""; }
  else {
    g.style("opacity", 0).transition().duration(420).style("opacity", 1);
    old.transition().delay(420).remove();
    const L = ln.getTotalLength(); ln.style.strokeDasharray = L + " " + L; ln.style.strokeDashoffset = L; ln.getBoundingClientRect();
    d3.select(ln).interrupt().transition().duration(900).ease(d3.easeCubicOut).styleTween("stroke-dashoffset", () => d3.interpolateNumber(L, 0)).on("end", () => { ln.style.strokeDasharray = ""; });
  }
}
// the film strip: today, the most-found map for each side, and a few of the random maps
const CODES = "Party codes are the Election Commission's.";   // shown with the list of sides; not on the sample, whose sides are invented
// A side's full name, where its label is only a code. The name is the data file's; nothing is made up here.
const fullOf = sd => sd.name && sd.name !== sd.label && sd.label === (sd.short || sd.label) ? sd.name : "";
// Today's official count per side, only where it differs from the machine-vote count the page uses. From the view's own file
// (stats[].today_official); an x1.5 view has the same map today, so it takes the State's figures that meta.json copies from that file.
const todayOff = () => { const o = {}; (D.stats || []).forEach(q => { if (q.today_official != null && q.today_official !== q.today) o[q.side] = q.today_official; });
  return Object.keys(o).length ? o : ((META && D.state && (META.draw_today_official || {})[D.state.code]) || {}); };
function filmList() {
  // three groups. The random maps shown are the first ones in the file, and the strip says so: no side's count steers the choice.
  const nn = D.plans.neutral.length, k = Math.min(nn, W > 1000 ? 5 : 3);
  return [{ cap: "Compare", maps: [{ kind: "today", i: 0, c: "Today's lines" }] },
    { cap: "Most found for each side, by the same rules", maps: RS.map((j, k) => ({ kind: "best", i: k, c: D.sides[j].short || D.sides[j].label })) },
    { cap: `Random · the first ${k} in the file`, maps: d3.range(k).map(i => ({ kind: "neutral", i, c: "Random " + String(i + 1).padStart(3, "0") })) }];
}
function film() {
  const fc = { type: "FeatureCollection", features: feats }, mp = d3.geoPath(d3.geoIdentity().reflectY(true).fitSize([92, 70], fc));
  const names = D.sides.map(sd => esc(sd.short || sd.label)), dark = D.sides.map(sd => d3.color(sd.colour).darker(.9));   // each count carries its side's short name: shown on narrow screens, a tooltip on wide ones
  const OFf = todayOff(), groups = filmList(); $("#dfilm").classList.toggle("two", groups.some(g => g.maps.some(m => m.c.length > 13)));
  $("#dfilm").style.gridTemplateColumns = groups.map(g => `repeat(${g.maps.length},${matchMedia("(min-width:861px)").matches ? "minmax(0,104px)" : "128px"})`).join(" 9px ");   // narrow screens: fixed cards, the strip scrolls sideways with its headings
  let col = 1; $("#dfilm").innerHTML = groups.map(g => { const c0 = col; col += g.maps.length + 1;
    return `<span class="cap" style="grid-column:${c0}/span ${g.maps.length}">${esc(g.cap)}</span>` + g.maps.map((m, q) => { const s = seatsOf(m);
    return `<button type="button" style="grid-row:2;grid-column:${c0 + q}" data-kind="${m.kind}" data-i="${m.i}" aria-pressed="${m.kind === cur.kind && +m.i === cur.i}"><svg viewBox="0 0 92 70">` +
      s.shapes.map((g, i) => `<path d="${mp(g)}" fill="${tint(D.sides[s.lead[i]].colour, .82)}" stroke="#FBFCFA" stroke-width=".8" stroke-linejoin="round"/>`).join("") +
      `</svg><span class="c">${esc(m.c)}</span>` + ((ofc, row) => row(s.won, ofc ? "by machine votes" : "") + (ofc ? row(s.won.map((n, j) => OFf[D.sides[j].key] != null ? OFf[D.sides[j].key] : n), "officially") : ""))(m.kind === "today" && Object.keys(OFf).length > 0,
        (ns, cap) => `<span class="t">${cap ? `<span class="oc">${cap}</span>` : ""}${ns.map((n, j) => `<span class="tr" style="color:${dark[j]};--c:${D.sides[j].colour}" title="${names[j]}: ${n}${cap ? " " + cap : ""}"><i class="k">${names[j]}</i>${n}</span>`).join("")}</span>`) + `</button>`; }).join(""); }).join("");
}
let railWait = false;
function rail() {
  if (typeof window.MapCards !== "function") { if (!railWait) { railWait = true; document.addEventListener("mapcards", () => { railWait = false; rail(); }, { once: true }); } return; }   // the page's cards are not defined yet: draw the panel when they are
  const s = seatsOf(cur), t = seatsOf({ kind: "today", i: 0 }), tot = d3.sum(D.blocks, b => d3.sum(b.votes) + (b.other || 0));
  const share = D.sides.map((_, j) => 100 * d3.sum(D.blocks, b => b.votes[j]) / tot);
  const title = cur.kind === "today" ? "Today's lines" : cur.kind === "best" ? "Most found for " + D.sides[RS[cur.i]].label : "Random map " + String(cur.i + 1).padStart(3, "0");
  const lo = d3.min(D.hist, h => h.findIndex(v => v > 0)), hi = d3.max(D.hist, h => h.length - 1 - h.slice().reverse().findIndex(v => v > 0));
  const TN = t.n, diff = TN !== N, onToday = cur.kind === "today", OF = todayOff(), WT = !diff && D.where_today && (D.where_today.lines || []).length ? D.where_today : null;
  const all = (diff ? [] : [t.won]).concat(D.plans.best.map((_, i) => seatsOf({ kind: "best", i }).won)), x0 = Math.max(0, Math.min(lo, d3.min(all, w => d3.min(w))) - 1), x1 = Math.min(N, Math.max(hi, d3.max(all, w => d3.max(w))) + 1);
  const ph = matchMedia("(max-width:860px)").matches, w = ph ? Math.max(220, Math.round(($("#dpanel").clientWidth || 340) - 2)) : 166, VH = ph ? 50 : 43, TY = ph ? 48.5 : 42.5, GAP = ph ? 19 : 11, x = d3.scaleLinear().domain([x0 - .5, x1 + .5]).range([0, w]), bw = Math.max(3, x(1) - x(0) - 2), ymax = d3.max(D.hist, h => d3.max(h)), y = v => 27 * v / ymax;
  const [natLead, natRest] = D.not_a_test_lead ? [D.not_a_test_lead, D.not_a_test_more || ""] : D.not_a_test ? window.MapCards.split(D.not_a_test) : ["", ""];   // the lead and the rest as the data file splits them, when it does
  const wtT = !diff && D.where_today && D.where_today.title, nSeg = d3.sum(D.blocks, b => b.segments ? b.segments.length : 1);   // a block can hold several segments (MP Indore)
  const lineTitle = diff ? `${nf.format(D.n_maps)} drawings with ${N} seats` : wtT ? wtT.charAt(0).toUpperCase() + wtT.slice(1) : `Where today's count sits among ${nf.format(D.n_maps)} drawings`;
  $("#dpanel").innerHTML = `<nav class="crumb" aria-label="Where you are"><button type="button" data-go="india">India</button><span>›</span>${D.stub ? `<b>${esc(D.state.name)}</b>` : `<button type="button" data-go="st">${esc(D.state.name)}</button>`}<span>›</span><b>Lines</b></nav>
    <h2>${esc(D.state.name)}</h2>
    <p class="sub"><span data-a="segments">${nSeg}</span> assembly segments, ${diff ? N + " seats in the drawn maps, " + TN + " seats today" : N + " seats"}.</p>
    <div class="kicker">Same votes, different lines</div><div data-card-strip></div><p class="hypl">Hypothetical; not a prediction; not a proposal.</p>
    <div class="dcred"><p>Outline of India and State lines: Survey of India, Government of India. This page is independent work; it is not from the Election Commission of India, the Delimitation Commission or any government body.</p><p>Segment shapes: community data (DataMeet), fitted to the State's Survey of India boundary; approximate.</p></div>
    <h2 class="lt" data-a="heading">${esc(lineTitle)}</h2>
    <p class="each">Each bar shows how many drawings gave that side that many seats.</p>
    ${D.not_a_test ? `<p class="nat1"><b>${esc(natLead)}</b></p>` : ""}
    <div class="axis"><span></span><span></span><span style="grid-column:1/3;white-space:nowrap">sides by 2024 votes</span><span style="white-space:nowrap">seats in <span data-a="draws">${nf.format(D.n_maps)}</span> draws${D.n_runs ? " (" + D.n_runs + " runs)" : ""}</span><span style="text-align:right">this map</span></div>
    ${D.sides.map((sd, j) => { const h = D.hist[j], bk = bestOf(j), bj = bk < 0 ? null : seatsOf({ kind: "best", i: bk }).won[j], h0 = h.findIndex(v => v > 0), h1 = h.length - 1 - h.slice().reverse().findIndex(v => v > 0),
        st = (D.stats || []).find(q => q.side === sd.key) || {}, m90 = st.mid90, of = OF[sd.key], ofL = of == null ? "" : diff ? `Today: ${t.won[j]} of ${TN} by machine votes; ${of} of ${TN} officially.` : `Today: ${t.won[j]} by machine votes; ${of} officially.`, wtL = WT ? ((WT.lines.find(l => l.side === sd.key) || {}).text || "") : "", pct = st.vote_share_pct != null ? st.vote_share_pct : share[j], lab = v => v === s.won[j] || (m90 ? v === m90[0] || v === m90[1] : v === h0 || v === h1), nx = v => [1, 2, 3].some(d => v + d <= x1 && lab(v + d) && x(v + d) - x(v) < GAP), pv = v => [1, 2, 3].some(d => v - d >= x0 && lab(v - d) && x(v) - x(v - d) < GAP);   // two labels close together move apart
      return `<div class="side${diff ? " df" : ""}" data-a="side" data-side="${esc(sd.key)}" data-today="${t.won[j]}"><i class="chip" style="background:${sd.colour}"></i><div class="hd"><span class="nm" data-a="side-name">${esc(sd.label)}</span>${fullOf(sd) ? `<span class="fl">${esc(fullOf(sd))}</span>` : ""}</div><div class="vw">${sd.note ? "" : `<span class="vs" data-a="side-share"${D.vote_share_note ? ` title="${esc(D.vote_share_note)}"` : ""}>${(Math.round(pct * 10 + 1e-6) / 10).toFixed(1)}% of machine votes</span>`}${diff && !onToday ? `<span class="vs td">today: ${t.won[j]} of ${TN} seats</span>` : ""}</div>
        <svg viewBox="0 0 ${w} ${VH}" role="img" aria-label="${esc(sd.label)}: how many draws give each number of seats; ${m90 ? "at least 9 in 10 give " + m90[0] + " to " + m90[1] + "; " : ""}ever ${h0} to ${h1}"><title>${esc(sd.label)}: ${m90 ? "at least 9 in 10 draws give " + m90[0] + " to " + m90[1] + " seats; " : ""}ever: ${h0} to ${h1}</title>
          ${d3.range(x0, x1 + 1).map(v => (h[v] ? `<rect x="${x(v) - bw / 2}" y="${28 - y(h[v])}" width="${bw}" height="${Math.max(1, y(h[v]))}" fill="${tint(sd.colour, v === s.won[j] && !(diff && onToday) ? 1 : .42)}" rx="1"><title>${nf.format(h[v])} draws</title></rect>` : "") +
            `<path d="M${x(v)},28.5 v${m90 ? 1.6 : 2.6}" stroke="#14202B" stroke-width=".7" stroke-opacity=".55"/>` +
            (lab(v) ? `<text x="${x(v) + (nx(v) && !pv(v) ? 1 : pv(v) && !nx(v) ? -1 : 0)}" y="${TY}" text-anchor="${nx(v) && !pv(v) ? "end" : pv(v) && !nx(v) ? "start" : "middle"}"${v === s.won[j] ? ' style="fill:#14202B;font-weight:500"' : ""}>${v}</text>` : "")).join("")}
          <line x1="0" x2="${w}" y1="28.5" y2="28.5" stroke="#14202B" stroke-width=".8"/>
          ${m90 ? `<path d="M${x(m90[0]) - bw / 2},30.6 v2.6 H${x(m90[1]) + bw / 2} v-2.6" fill="none" stroke="#14202B" stroke-width="1.1"/>` : ""}
          ${diff ? "" : `<path d="M${x(t.won[j])},28.5 l-3.6,-6 h7.2 z" fill="#14202B"><title>today's lines</title></path>`}
          ${bj == null ? "" : `<path d="M${x(bj) - 3.5},0 v28 M${x(bj) - 3.5},0.6 h8 l-2.2,2.6 l2.2,2.6 h-8" fill="#14202B" stroke="#14202B" stroke-width=".8" stroke-opacity=".9"><title>most found for this side</title></path>`}
        </svg><div class="cw"><span class="n">${s.won[j]}</span><span class="d">${diff ? (onToday ? "of " + TN : "of " + N) : onToday ? "" : "today " + t.won[j]}</span></div>${sd.note ? `<span class="nt">${esc(sd.note)}</span>` : ""}${ofL && !wtL ? `<span class="of">${ofL}</span>` : ""}${wtL ? `<span class="wt" data-a="where-today">${esc(wtL)}</span>` : ""}</div>`; }).join("")}
    <p class="lab" style="margin-top:7px;white-space:nowrap">${diff ? "" : `<b style="color:var(--ink)">▼</b> today's lines · `}<svg width="9" height="9" viewBox="0 0 9 9" style="vertical-align:-1px"><path d="M1,0 v9 M1,.8 h6.5 l-1.8,2 l1.8,2 h-6.5" fill="none" stroke="#14202B"/></svg> most found · darker bar: the map on screen${D.stats && D.stats[0] && D.stats[0].mid90 ? `<br><svg width="15" height="7" viewBox="0 0 15 7" style="vertical-align:0"><path d="M1,1 v4 h13 v-4" fill="none" stroke="#14202B" stroke-width="1.1"/></svg> at least 9 in 10 draws give a count inside the bracket` : ""}</p>
    ${WT && (WT.caution || []).length ? `<div class="wtc">${WT.caution.map((c, i) => i === WT.caution.length - 1 && /^Hypothetical/.test(c) ? `<p><b>${esc(c)}</b></p>` : `<p>${esc(c)}</p>`).join("")}</div>` : ""}
    ${(D.today_vs_official || []).length && Object.keys(OF).length ? `<p class="lab of">Today's counts here use votes on voting machines. ${D.today_vs_official.map(r => `In the official 2024 result, ${esc(r.seat)} went to ${esc(r.official_party)}${r.margin != null ? " by " + nf.format(r.margin) + " votes" : ""}; by machine votes, ${esc(r.machine_party)} leads it.`).join(" ")}</p>` : ""}
    ${diff ? `<p class="lab" style="margin-top:8px">${esc(D.today_note || `The bars count the ${N}-seat maps only; today's ${TN}-seat map is not among them.`)}</p>` : ""}
    <div class="filmh"><div class="now"><b>${esc(title)}</b><span class="acts"><button type="button" data-act="play">${timer ? "Pause" : "Play"}</button></span></div><div class="film" id="dfilm"></div></div>
    ${natRest ? `<details class="fold"><summary>Why this is not a fairness test</summary><p>${esc(natRest)}</p></details>` : ""}
    ${D.rule_text || D.counts_note ? `<details class="fold"><summary>How a random map is drawn</summary>${D.rule_text ? `<p>${esc(D.rule_text)}</p>` : ""}${D.counts_note ? `<p>${esc(D.counts_note)}</p>` : ""}</details>` : ""}
    ${D.search_text ? `<details class="fold"><summary>What "most found" means</summary><p>${esc(D.search_text)}</p></details>` : ""}
    ${(D.limits || []).length ? `<details class="fold" data-fold="limits"><summary>Limits of this test</summary><ul class="lim" data-a="limits">${D.limits.map(l => `<li>${esc(l)}</li>`).join("")}</ul></details>` : ""}
    <details class="fold"><summary>Who is in each side</summary><ul class="lim">${D.sides.map(sd => `<li><i class="chip" style="background:${sd.colour}"></i><b>${esc(sd.short || sd.label)}</b>${sd.name && sd.name !== (sd.short || sd.label) ? ` ${esc(sd.name)}` : ""}</li>`).join("")}</ul>${D.stub ? "" : `<p class="lab pcn">${CODES}</p>`}</details>
    <details class="fold"><summary>How to read the map</summary><p id="dread"></p></details>
    ${(D.sources || []).length ? `<details class="fold" data-fold="sources"><summary>Sources</summary><ul class="lim src">${D.sources.map(x => typeof x === "string" ? `<li>${esc(x)}</li>` : `<li>${/^https:\/\//.test(x.url || "") ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>` : esc(x.label)}</li>`).join("")}</ul></details>` : ""}`;   /* sources as given in the file (wording finding 9) */
  window.MapCards($("#dpanel"), D.state.code, diff ? "more" : "random");
  const limFold = $('#dpanel [data-fold="limits"]'), srcFold = $('#dpanel [data-fold="sources"]');
  if (limFold) limFold.querySelector("summary").textContent = `Limits of this test · ${limFold.querySelectorAll("li").length} points`;
  if (srcFold) srcFold.querySelector("summary").textContent = `Sources · ${srcFold.querySelectorAll("li").length}`;
  // numbers under a side's bars that still touch after the nudge: keep this map's count (the bold one), hide the bracket end beside it.
  // The bracket is still drawn and the chart's label and tooltip keep every number.
  document.querySelectorAll("#draw .side svg").forEach(sv => { const ts = [...sv.querySelectorAll("text")], bx = ts.map(t => t.getBoundingClientRect()), hit = (a, b) => a.left < b.right + 1 && b.left < a.right + 1;
    ts.forEach((t, i) => { if (t.style.fontWeight) return; for (let k = 0; k < ts.length; k++) if (k !== i && ts[k].style.display !== "none" && hit(bx[i], bx[k]) && (ts[k].style.fontWeight || k < i)) { t.style.display = "none"; break; } }); });
  const when = D.stub ? "in the invented sample votes" : "in 2024";
  // a dot that stands for more than one segment (MP Indore: one block of 5) is named, from the file, so "Each dot is one assembly segment" stays true
  const NUMW = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], manyDots = D.blocks.filter(b => b.segments && b.segments.length > 1)
    .map(b => ` In ${esc(D.state.name)}, one dot in ${esc(b.district)} stands for ${NUMW[b.segments.length] || b.segments.length} segments.`).join("");
  $("#dread").innerHTML = `<b>Each dot</b> is one assembly segment, in the colour of the side that led there ${when}.${manyDots} The dots never move. <b>Ink lines</b> are the seats of the map on screen, and each seat is filled with the colour of the side whose votes add up to most inside it. Hypothetical; not a prediction; not a proposal. Shapes: community data (DataMeet), approximate.${D.not_a_test ? " " + esc(D.not_a_test) : ""}`;

  $("#dkey").innerHTML = `<li><svg viewBox="0 0 26 15"><circle cx="6" cy="7.5" r="3.6" fill="#8A949C" stroke="#FBFCFA"/><circle cx="18" cy="7.5" r="3.6" fill="#8A949C" stroke="#FBFCFA"/></svg><span><b>Each dot</b> is one assembly segment, in the colour of the side that led there ${when}.${manyDots} The dots never move.</span></li>
    <li><svg viewBox="0 0 26 15"><path d="M1,11 l7,-6 l8,5 l9,-6" fill="none" stroke="#14202B" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg><span><b>Ink lines</b> are the seats of the map on screen.</span></li>
    <li><svg viewBox="0 0 26 15"><rect x="1.5" y="1.5" width="23" height="12" rx="2" fill="${tint("#8A949C", .4)}" stroke="#14202B" stroke-width="1.2"/></svg><span><b>A seat's colour</b> is the side whose votes add up to most inside it.</span></li>
    <li><svg viewBox="0 0 26 15"><path d="M1,11 l7,-6 l8,5 l9,-6" fill="none" stroke="#14202B" stroke-opacity=".26" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>Grey bands</b> ${D.blocks.every(b => b.seat_today) ? "and names are today's seats" : "are today's lines"}, to compare.</span></li>`;
}
function show(instant) { stage(instant); rail(); film(); }
function pickPlan(c, instant) { cur = c; show(instant); setHash(); }
function nextNeutral() { let i; do { i = Math.floor(Math.random() * D.plans.neutral.length); } while (D.plans.neutral.length > 1 && cur.kind === "neutral" && i === cur.i); pickPlan({ kind: "neutral", i }); }
function onClick(e) {
  const b = e.target.closest("button"); if (!b) return;
  if (b.closest(".opts") && b.dataset.go) stop();
  if (b.dataset.kind) { stop(); pickPlan({ kind: b.dataset.kind, i: +b.dataset.i }); }
  else if (b.dataset.act === "play") { if (timer) stop(); else { nextNeutral(); timer = setInterval(nextNeutral, 1500); } rail(); film(); }
  else if (b.dataset.go === "india") { stop(); location.hash = "india"; }
  else if (b.dataset.go === "st") up();
}
function stop() { if (timer) { clearInterval(timer); timer = null; } }
let own = "";
function setHash() {
  const t = tokens(), h = "draw-" + (t[1] || "sample") + "-" + (cur.kind === "today" ? "today" : cur.kind === "best" ? "best" + cur.i : "n" + cur.i) + (t.includes("still") ? "-still" : "");
  own = "#" + h; try { if (location.hash !== own) history.replaceState(null, "", own); } catch (e) { }
}
const setD = (el, d) => d ? el.setAttribute("d", d) : el.removeAttribute("d");   // d3 gives null for an empty mesh
let META = null;   // site/meta.json, read once: draw_files and today's official counts
async function open() {
  shell(); const t = tokens(), key = t[1] || "sample";
  if (!D || D.key !== key) {
    try {
      if (key === "sample") throw new Error("no sample view on this page");   // the sample lives in look/, which the published copy does not carry: back to India, quietly
      else { const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
        const m = META || (META = await fetch("meta.json").then(r => r.json()).catch(() => ({}))), file = (m.draw_files || {})[key] || key;   // one way of counting per State: meta.draw_files sends a view to its alliance recount; the route key stays the same
        [D, topo] = await Promise.all([get(`draw-${file}.json`), get(`draw-${file}.topo.json`)]); D.file = file; }
    } catch (e) { root.classList.remove("on"); console.warn("draw: " + e.message); const c = (/^[SU]\d\d/.exec(key) || [])[0];
      try { history.replaceState(null, "", "#" + (c || "india")); } catch (x) { location.hash = c || "india"; return; }
      own = ""; dispatchEvent(new Event("hashchange")); return; }
    D.key = key;
    { const geo = topo.objects.blocks.geometries, gid = g => g.properties && g.properties.id;                    // blocks and shapes are joined by id when both carry one; else by order
      if (geo.every(g => gid(g) != null) && D.blocks.every(b => b.id != null)) {
        const at = new Map(D.blocks.map((b, i) => [String(b.id), i])), kept = geo.filter(g => at.has(String(gid(g))));
        if (kept.length < geo.length) console.warn("draw: " + (geo.length - kept.length) + " shapes have no block row and are not drawn");
        const first = kept.map(g => at.get(String(gid(g)))), used = new Set(first), perm = first.concat(D.blocks.map((_, i) => i).filter(i => !used.has(i)));
        topo.objects.blocks.geometries = kept; D.no_shape = perm.length - kept.length; D.blocks = perm.map(i => D.blocks[i]);
        new Set([D.plans.today].concat(D.plans.best, D.plans.neutral)).forEach(pl => { pl.assign = perm.map(i => pl.assign[i]); });   // a Set: one plan object may be listed twice
      } }
    G = topo.objects.blocks.geometries; G.forEach((g, i) => { g.i = i; }); N = D.n_seats; S = D.sides.length; seatCache = new Map(); RS = D.sides.map((s, j) => s.key === "OTHERS" ? -1 : j).filter(j => j >= 0);
    feats = topojson.feature(topo, topo.objects.blocks).features;
    $("#dback").textContent = "← " + (D.stub ? "India" : D.state.name);
    $("#dstub").hidden = !D.stub; $("#dstub").textContent = key === "sample" ? "Sample data · not a result" : "Test run · not a result"; $("#dkick").textContent = D.state.name + " · the lines";
    $("#ddeck").textContent = key === "sample" ? "Invented votes for three made-up sides, on a mirrored map. It shows how this view works. It says nothing about any real State." : "One election, one set of votes. Move the lines between seats and the count of seats changes.";
  }
  const p = t.find(x => /^(today|best\d+|n\d+)$/.test(x));
  cur = !p || p === "today" ? { kind: "today", i: 0 } : p.startsWith("best") ? { kind: "best", i: Math.min(D.plans.best.length - 1, +p.slice(4) || 0) } : { kind: "neutral", i: Math.min(D.plans.neutral.length - 1, +p.slice(1)) };
  $("#dnat").hidden = !D.not_a_test; $("#dnat").textContent = D.not_a_test || "";
  if (typeof window.MapCards !== "function") await new Promise(r => document.addEventListener("mapcards", r, { once: true }));   // the panel uses the page's cards: wait until the page has defined them
  root.classList.add("on"); layout(); show(true);
  document.documentElement.dataset.draw = "1";
  { const app = document.querySelector(".app"); if (app) app.inert = true; }                 // the page under this view takes no Tab and no click
}
function route() { if (tokens()[0] === "draw") { if (location.hash !== own) open(); } else if (root) { stop(); root.classList.remove("on"); delete document.documentElement.dataset.draw; own = ""; const app = document.querySelector(".app"); if (app) app.inert = false; } }
addEventListener("hashchange", route); route();
})();
