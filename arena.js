"use strict";
// Geometry is in grid units. One projection is shared by meshes, sprite anchors and hit testing.
const arena = (() => {
  const W = 1000,
    PI = Math.PI,
    TAU = 2 * PI;
  const portraitView=matchMedia("(orientation:portrait) and (max-width:640px)");
  let H=575;
  portraitView.addEventListener("change",()=>{if(canvas?.isConnected)refresh()});
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = {get matches() { return systemMotion.matches || preferences.reduce; }};
  let enabled = true;
  try {
    const savedCamera=localStorage.getItem("godfall-camera");
    enabled = savedCamera ? savedCamera==="depth" : !matchMedia("(pointer:coarse) and (max-width:950px)").matches;
  } catch {}
  let canvas, c, buttons, paintId, backdrop, textureKey, scene, anim, pending;
  // The expedition owns the board by default. Another mode can lend its own scene with arena.use().
  let source = null;
  const S = {
    units: () => source ? source.units() : B.units,
    terrain: () => source ? source.terrain() : B.terrain,
    shadows: () => source ? [] : B.shadows,
    at: (p) => source ? source.units().find((u) => u.hp > 0 && u.p === p) : at(p),
    tile: (p) => source ? source.terrain()[p] : tile(p),
    land: () => source ? source.land() : land(),
    byId: (id) => source ? source.units()[id] : byId(id),
    alive: () => source ? source.units().filter((u) => u.hp > 0) : alive(),
    power: (u) => source ? u.atk : power(u),
    armor: (u) => source ? 0 : armor(u),
    reachable: (u, parents) => source ? source.reachable(u, parents) : reachable(u, parents),
    portrait: (u) => source ? source.portrait(u) : portrait(u),
    hero: () => source ? source.hero() : R.h,
    color: () => source ? source.color() : heroes[R.h].color,
    selected: () => source ? source.selected() : selection.id,
    busy: () => source ? source.busy() : busy,
    pred: () => source ? null : pred,
    effects: () => source ? source.effects() : effects,
    ground: (p) => ground[S.tile(p)]?.[0] ?? "",
    scene: () => source ? source.scene() : B,
    // Borrowed scenes have no turn order to show over enemies.
    plain: () => !!source,
  };
  const clip = (n) => Math.min(1, Math.max(0, n)),
    mix = (a, b, t) => a + (b - a) * t;
  function project(X, Y, Z = 0) {
    // A steeper phone camera keeps the back row nearly as large as the front.
    if(H===900){
      // The card mode keeps its hand in one row, so its board gets taller rows and larger figures.
      const size=1270/(12.4-(Y-3)*.21-Z*.9777);
      return [500+(X-4.5)*size,452+((Y-3)*1.24-Z*.21)*size,size];
    }
    if(H===720){
      const size=1270/(12.4-(Y-3)*.21-Z*.9777);
      return [500+(X-4.5)*size,354+((Y-3)*.9777-Z*.21)*size,size];
    }
    // Pinhole camera looking down at 54 degrees, near edge towards the viewer.
    const depth = 12.4 - (Y - 3) * 0.588 - Z * 0.809;
    const scale = 1120 / depth;
    return [500 + (X - 4.5) * scale, 256 + ((Y - 3) * 0.809 - Z * 0.588) * scale, scale];
  }
  const center = (p, z = 0) => project(x(p) + 0.5, y(p) + 0.5, z);
  function rect(p, inset = 0, z = 0) {
    const a = x(p),
      b = y(p),
      i = inset,
      j = 1 - i;
    return [
      [i, i],
      [j, i],
      [j, j],
      [i, j],
    ].map(([u, v]) => project(a + u, b + v, z));
  }
  function footprint(button, p) {
    const pts = rect(p);
    // Let a click on the visible head pick the figure, without covering the cell centre behind it.
    if (S.at(p)) {
      const [a, b, s] = center(p);
      pts.splice(
        1,
        0,
        [a - s * 0.21, pts[0][1]],
        [a - s * 0.18, b - s * 0.56],
        [a + s * 0.18, b - s * 0.56],
        [a + s * 0.21, pts[1][1]],
      );
      button.style.zIndex = String(2 + y(p));
    }
    const X = pts.map((q) => q[0]),
      Y = pts.map((q) => q[1]);
    const l = Math.min(...X),
      t = Math.min(...Y),
      w = Math.max(...X) - l,
      h = Math.max(...Y) - t;
    Object.assign(button.style, {
      left: (l / W) * 100 + "%",
      top: (t / H) * 100 + "%",
      width: (w / W) * 100 + "%",
      height: (h / H) * 100 + "%",
      clipPath:
        "polygon(" +
        pts.map(([a, b]) => ((a - l) / w) * 100 + "% " + ((b - t) / h) * 100 + "%").join(",") +
        ")",
    });
  }
  function poly(pts, fill, stroke, width = 1) {
    c.beginPath();
    for (let [a, b] of pts) c.lineTo(a, b);
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function line(pts, color, w = 1) {
    c.beginPath();
    for (let [a, b] of pts) c.lineTo(a, b);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  function oval(a, b, w, h, color, edge, l = 1) {
    c.beginPath();
    c.ellipse(a, b, w, h, 0, 0, TAU);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (edge) {
      c.lineWidth = l;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function glow(a, b, r, color) {
    let g = c.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(a - r, b - r, r * 2, r * 2);
  }
  function local(pt, draw) {
    c.save();
    c.translate(pt[0], pt[1]);
    c.scale(pt[2] / 100, pt[2] / 100);
    draw();
    c.restore();
  }
  // Paint the top and the vertical faces of the slab with the illustrated material.
  // Faces are trapezoids with horizontal top and bottom edges in this camera.
  const ink = "#12131b";
  const sheets = Object.fromEntries(
    Array.from(document.querySelectorAll("#atlases img"), (el) => [el.id, el]),
  );
  const props = {
    wall: 0,
    mana: 2,
    fire: 3,
    grave: 4,
    briar: 5,
    well: 6,
    ice: 7,
    sun: 9,
    shade: 10,
    pit: 11,
  };
  const propSize = [81, 108, 58, 66, 61, 65, 58, 56, 61, 51, 48, 77];
  let ready = false, loading;
  function warmUp() {
    loading ??= Promise.all(Object.values(sheets).map(el=>{
      if(el.dataset.src&&!el.hasAttribute("src"))el.src=el.dataset.src;
      return el.decode();
    }))
    .then(() => {
      ready = true;
      if (canvas?.isConnected) refresh();
    })
    .catch(() => {
      loading = null;
      enabled = false;
      if (canvas?.isConnected) render();
      toast("Не удалось загрузить графику арены. Включён вид сверху.");
    });
  }
  // Keep only small decoded textures on the animation path. Never sample a full sheet per frame.
  const sprites = new Map();
  function sprite(name, slot) {
    const key = name + ":" + slot;
    if (sprites.has(key)) return sprites.get(key);
    const box = frames[name][slot],
      layer = document.createElement("canvas");
    const scale = (name === "icons" ? 90 : 180) / Math.max(box[2], box[3]);
    layer.width = Math.round(box[2] * scale);
    layer.height = Math.round(box[3] * scale);
    const g = layer.getContext("2d");
    g.imageSmoothingQuality = "high";
    if (name.startsWith("actors-")) g.filter = "brightness(1.12) saturate(1.08)";
    g.drawImage(sheets[name], ...box, 0, 0, layer.width, layer.height);
    sprites.set(key, layer);
    return layer;
  }
  function stamp(name, slot, X, Y, width, height, anchor = 0.5) {
    const tex = sprite(name, slot);
    const scale = Math.min(width / tex.width, height / tex.height),
      w = scale * tex.width,
      h = scale * tex.height;
    c.drawImage(tex, X - w / 2, Y - h * anchor, w, h);
  }
  function material(pts, name, index, n) {
    const sheet = sheets[name],
      sx = sheet.naturalWidth / n,
      sy = sheet.naturalHeight / n,
      a = (index % n) * sx,
      b = Math.floor(index / n) * sy;
    const [tl, tr, br, bl] = pts;
    const top = tl[1],
      height = bl[1] - top;
    const strips = Math.max(1, Math.ceil(Math.abs(tl[0] - bl[0]) * 0.65));
    c.save();
    poly(pts);
    c.clip();
    for (let i = 0; i < strips; i++) {
      const f = i / strips,
        mid = f + 0.5 / strips;
      const left = mix(tl[0], bl[0], mid) - 0.75,
        right = mix(tr[0], br[0], mid) + 0.75;
      c.drawImage(
        sheet,
        a + 1,
        b + 1 + (sy - 2) * f,
        sx - 2,
        (sy - 2) / strips,
        left,
        top + height * f - 0.5,
        right - left,
        height / strips + 1,
      );
    }
    c.restore();
  }
  const altarHeight = 0.31;
  // All tiers share the same world coordinates as the walkable tile.
  function stoneTier(p, inset, base, top, texture, index, n, trim) {
    let bottom = rect(p, inset, base),
      lid = rect(p, inset, top);
    const front = [lid[3], lid[2], bottom[2], bottom[3]];
    const [a, b] = x(p) < 4 ? [1, 2] : [0, 3];
    poly([bottom[a], bottom[b], lid[b], lid[a]], "#322a28", "#18141b");
    material(front, "frieze", 3, 2);
    poly(front, "#100e1866", "#21181b");
    material(lid, texture, index, n);
    poly(lid, null, trim, 1.3);
    line([bottom[3], bottom[2]], "#120f13", 1.3);
  }
  function foundation(p) {
    c.save();
    // Occlusion stays at the footprint, with no detached cast shadow.
    c.shadowBlur = 9;
    c.shadowColor = "#07060ceb";
    c.shadowOffsetY = 2;
    poly(rect(p, 0.086), "#100e14aa");
    c.restore();
    stoneTier(p, 0.087, 0, 0.074, "masonry", 4, 3, "#a49580");
    stoneTier(p, 0.152, 0.074, 0.236, "frieze", 0, 2, "#211715");
    stoneTier(p, 0.13, 0.236, altarHeight, "altar-stone", 0, 1, "#d1a462");
  }
  function altarProps(p, time) {
    const X = x(p) + 0.5,
      Y = y(p) + 0.5;
    const pulse = time * 0.005 + p;
    // The cup and both groups of candles stand on the back of the top slab.
    for (const dx of [-0.26, 0, 0.26]) {
      const cup = dx === 0,
        point = project(X + dx, Y - (cup ? 0.08 : 0.18), altarHeight);
      local(point, () => {
        const h = cup ? 34 : 24;
        glow(0, -h * 0.7, 22 + Math.sin(pulse + dx * 14) * 3, cup ? "#ff813b61" : "#ffb946bb");
        c.shadowBlur = 3;
        c.shadowColor = "#1f0a08ce";
        c.shadowOffsetY = 2;
        stamp("offerings", cup ? 1 : 0, 0, 0, h, h, 1);
      });
    }
  }
  function standingPoint(p) {
    const point = center(p, S.tile(p) === "altar" ? altarHeight : 0);
    if (S.tile(p) === "altar") point[1] -= 0.075 * point[2];
    return point;
  }
  function floorTexture() {
    const layer = document.createElement("canvas");
    layer.width = W * 1.6;
    layer.height = H * 1.6;
    const save = c;
    c = layer.getContext("2d");
    c.scale(1.6, 1.6);
    c.imageSmoothingQuality = "high";
    for (let p of cells) {
      let face = rect(p, 0.002),
        kind = S.tile(p);
      if (y(p) === 5) {
        const bottom = rect(p, 0.002, -1.2);
        let edge = [face[3], face[2], bottom[2], bottom[3]];
        material(edge, "frieze", p % 2 ? 2 : 3, 2);
        poly(edge, "#0a0a18a3", ink, 1);
      }
      const col = x(p) === 0 ? 0 : x(p) === 8 ? 2 : 1,
        row = y(p) === 0 ? 0 : y(p) === 5 ? 2 : 1;
      const corner = row !== 1 && col !== 1;
      const detail = corner || ["sun", "shade", "mana", "well"].includes(kind);
      if (detail) material(face, "frieze", corner ? 0 : 1, 2);
      else if (kind === "floor" && (p * 7 + y(p) * 5 + S.land()) % 11 < 6) {
        // Cosmetic variation is deterministic and does not advance the run RNG.
        const variation = (x(p) * 11 + y(p) * 7 + S.land() * 5) % 9;
        material(face, "paving", variation, 3);
      } else material(face, "masonry", row * 3 + col, 3);
      poly(face, ["#bd683610", "#526e3b18", "#45477511", "#bb965425","#bd683629","#559be02b"][S.land()], "#110f1890", 1);
      if (p % 2) poly(face, "#0e101c2a");
    }
    for (let p of cells)
      if (S.tile(p) !== "floor") {
        const pt = center(p),
          k = S.tile(p);
        if (k === "altar") foundation(p);
        local(pt, () => {
          if (k === "fire") glow(0, 0, 66, "#ff833c99");
          if (k === "mana") glow(0, -6, 57, "#74e3ffb5");
          if (k === "pit") stamp("shrine", 11, 0, 1, 93, 76);
        });
      }
    c = save;
    return layer;
  }
  function scenery(time) {
    for (let side of [-1, 1]) {
      c.save();
      c.translate(W / 2, 0);
      c.scale(side, 1);
      stamp("shrine", 15, 419, 137, 123, 107, 1);
      stamp("shrine", 12, 440, 107, 82, 104, 1);
      glow(386, 43, 65, "#ff773155");
      stamp("shrine", 1, 386, 107, 94, 105, 1);
      glow(386, 28, 21 + 3 * Math.sin(time * 0.006), "#ffc57463");
      c.restore();
    }
  }
  function prop(p, time) {
    if (S.tile(p) === "altar") return altarProps(p, time);
    let kind = S.tile(p),
      i = props[kind],
      size = propSize[i];
    if(i==null && source?.tileLabel){
      local(center(p),()=>{
        const tint={mist:"#c6e5fa",bog:"#b6d681",height:"#fff2bb",portal:"#d1a7ff",fragile:"#e8ad77",void:"#221629"}[kind];
        glow(0,-4,45,tint+"88");
        c.font="bold 38px sans-serif";
        c.textAlign="center";c.fillStyle=tint;c.fillText(source.tileLabel(kind),0,8);
      });
      return;
    }
    local(center(p), () => {
      if (kind === "fire") glow(0, -4, 40 + 6 * Math.sin(time * 0.006 + p), "#ff732878");
      if (kind === "mana") c.translate(0, -3 + Math.sin(time * 0.003) * 4);
      if (kind === "wall") {
        // Contact follows the V-shaped bottom rim of the illustrated stone foot.
        c.save();
        c.shadowColor = "#090812cc";
        c.shadowBlur = 5;
        line(
          [
            [-24, 16],
            [0, 23],
            [24, 16],
          ],
          "#130f1688",
          2,
        );
        c.restore();
        if (S.at(p - 9)) c.globalAlpha = 0.56;
      }
      if (S.at(p)) c.globalAlpha = 0.33;
      stamp("shrine", i, 0, 24, size + 6, size, 1);
    });
  }
  // Each actor owns a strip of four original full-body illustrations.
  // Idle, two opposing walking poses and the attack share a baseline and pixel scale.
  function figure(u, phase, stride, swing, recoil, time) {
    const id = u.hero ? (S.hero() < 4 ? S.hero() : 16 + S.hero()) : u.type >= 26 ? 28 + u.type - 26 : u.type === 23 ? 27 : 4 + u.pic,
      name = "actors-" + "abcdefgh"[Math.floor(id / 4)];
    const first = (id % 4) * 4;
    const frame = swing > 0.25 ? 3 : stride > 0.15 ? [1, 0, 2, 0][Math.floor((phase / PI) * 1.7) % 4] : 0;
    const box = frames[name][first + frame],
      reference = frames[name][first];
    const crowded=S.at(u.p-9) && canvas.clientWidth<600;
    const size = (crowded ? (u.boss ? 87 : 76) : u.boss ? 113 : u.hero ? 98 : 93) * (H === 900 ? 1.36 : 1);
    const scale = size / Math.max(reference[2], reference[3]);
    const w = box[2] * scale,
      h = box[3] * scale;
    const shift = frame === 3 ? 0.085 * w : 0;
    // The full sprite is never stretched. Feet land on the contact plane, spirits hover.
    const floaty = !u.hero && [5, 7, 14].includes(u.pic);
    const rise = floaty ? 5 + Math.sin(time * 0.003 + id) * 3 : stride * Math.abs(Math.sin(phase * 1.7)) * 4;
    c.translate(-recoil * 4, -rise);
    c.rotate(-0.16 * recoil);
    c.drawImage(sprite(name, first + frame), -w * 0.5 + shift, -h + 1, w, h);
  }
  // Snapshot only the visible action, never speculative moves from the damage preview.
  function beginAction(id, kind, target, card = null, rate = 1) {
    pending = null;
    if (reduced.matches) return;
    const parents = {};
    if (kind === "walk" || kind === "enemy") S.reachable(S.byId(id), parents);
    pending = {
      rate,
      id,
      kind,
      target,
      card,
      parents,
      old: S.units().map((u) => ({ ...u })),
      floor: S.terrain().slice(),
    };
  }
  function finishAction(area = []) {
    anim = null;
    if (!pending) return 0;
    let e = pending;
    pending = null;
    const u = S.byId(e.id),
      v = e.old[e.id];
    if (e.kind === "enemy") e.target = area[0];
    const walk = e.kind === "walk" || e.kind === "enemy";
    let p = e.kind === "walk" ? e.target : u.p;
    let route = [p];
    if (walk)
      while (e.parents[p] != null) {
        p = e.parents[p];
        route.unshift(p);
      }
    // A slide can finish beyond the normal movement radius.
    if (walk && route[0] !== v.p) route = [v.p, u.p];
    if (walk && route.at(-1) !== u.p) route.push(u.p);
    e.route = walk ? route : [v.p];
    e.run = (e.route.length - 1) * 205;
    e.swing = e.kind !== "walk" && e.target != null;
    e.magic = e.kind === "cast";
    e.warp = !!source?.warp?.();
    e.far = e.swing && (e.magic || dist(u.p, e.target) > 1);
    e.contact = e.run + (e.swing ? (e.far ? 320 : 170) : 0);
    e.fx = S.effects().slice();
    e.duration = e.contact + (e.swing || e.fx.length ? 340 : 60);
    if (e.card != null) {
      e.layers = spellFX.plan(e);
      e.duration = e.contact + Math.max(390, ...e.layers.map((a) => a.at + a.life));
    }
    e.fallen=e.old.filter(w=>w.hp&&!S.byId(w.id)?.hp);
    if(e.fallen.length)e.duration=Math.max(e.duration,e.contact+440);
    e.start = performance.now();
    anim = e;
    return e.duration;
  }
  function pose(u, elapsed) {
    let e = anim,
      old = e?.old[u.id],
      actor = e?.id === u.id;
    let pt = standingPoint(u.p),
      stride = 0,
      phase = 0,
      swing = 0,
      recoil = 0,
      alpha = 1,
      face = u.foe ? -1 : 1;
    let show = u,
      age = e ? elapsed - e.contact : 0;
    if (e) {
      if (age < 0 && old) show = old;
      if (!old) {
        alpha = clip(age / 220);
        if (e.layers) pt[1] += pt[2] * 0.27 * (1 - alpha) ** 2;
      }
      if (actor && elapsed < e.run) {
        let f = (elapsed / e.run) * (e.route.length - 1),
          k = Math.floor(f),
          p = e.route[k],
          q = e.route[k + 1];
        let a = standingPoint(p),
          b = standingPoint(q);
        pt = a.map((n, i) => mix(n, b[i], f - k));
        face = Math.sign(x(q) - x(p)) || face;
        stride = clip(elapsed / 35) * clip((e.run - elapsed) / 48);
        phase = f * PI * 1.35;
        if (e.floor[p] === "ice") stride = 0;
      } else if (old?.hp && old.p !== u.p && (!actor || !e.run)) {
        const a = standingPoint(old.p);
        if (e.magic && (e.warp || actor || u.p === e.old[e.id].p)) {
          if (age < 0) pt = a;
          alpha = clip(Math.abs(age) / 155);
        } else {
          let k = 1 - (1 - clip(age / 195)) ** 2;
          pt = pt.map((n, i) => mix(a[i], n, k));
          pt[1] -= Math.sin(PI * k) * 9;
        }
      }
      if (actor && e.swing && elapsed >= e.run) {
        let a = center(e.target),
          b = center(e.route.at(-1)),
          t = elapsed - e.run;
        let length = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        swing =
          t < 70 ? (-0.22 * t) / 70 : t < 170 ? mix(-0.22, 1, (t - 70) / 100) : 1 - clip((t - 170) / 190);
        if (t < 360) {
          face = Math.sign(a[0] - b[0]) || face;
          if (!e.far) {
            pt[0] += ((a[0] - b[0]) / length) * swing * 28;
            pt[1] += ((a[1] - b[1]) / length) * swing * 28;
          }
        }
      }
      if (old && u.hp + u.shield < old.hp + old.shield && age >= 0) {
        recoil = Math.sin(clip(age / 230) * PI);
        pt[0] += recoil * (u.foe ? 10 : -10);
      }
      if (!u.hp) alpha = old?.hp ? 1 - clip(age / 310) : 0;
    }
    return { u, show, pt, face, stride, phase, swing, recoil, alpha };
  }
  function badge(X, Y, text, color, size = 18) {
    const w = Math.max(size * 1.1, String(text).length * size * 0.61 + 5);
    const glyph = color === "#76532c" ? 0 : color === "#1a4a65" ? 2 : 1;
    const d = Math.max(w + 3, size * 1.42);
    stamp("icons", glyph, X, Y, d, d);
    c.fillStyle = "#fff6dc";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold " + size + 'px "Alegreya", sans-serif';
    c.strokeStyle = "#151215";
    c.lineWidth = 2.3;
    c.strokeText(text, X, Y + 1);
    c.fillText(text, X, Y + 1);
  }
  function puppet(q, time) {
    let { u, show, pt, face, stride, phase, swing, recoil, alpha } = q;
    if (alpha <= 0) return;
    const team = u.foe ? "#f18563" : u.hero ? "#ffdb85" : "#7fd8f2";
    let active = !S.busy() && u.id === S.selected(),
      spent = u.used && u.moved;
    local(pt, () => {
      c.globalAlpha = alpha;
      c.translate(0, 22);
      glow(0, -39, 58, u.foe ? "#ff774955" : u.hero ? "#ffda7a72" : "#77d7ff70");
      oval(4, -2, 40, 13, "#08091483");
      oval(0, 0, 34, 10, "#14131ad9", team, active ? 3.5 : 2.1);
      if (active) oval(0, 0, 39, 13, null, "#ffdf92", 1.3);
      c.save();
      if (spent) c.globalAlpha *= 0.83;
      c.scale(face, 1);
      if (!u.hp) c.rotate((1 - alpha) * -1.25);
      figure(u, phase, stride, swing, recoil, time);
      if (recoil > 0)
        glow(
          0,
          -29,
          43,
          "#ff6032" +
            Math.round(recoil * 205)
              .toString(16)
              .padStart(2, "0"),
        );
      c.restore();
    });
  }
  function statsOverlay({ u, show, pt, alpha }) {
    if (!show.hp || alpha < 0.45) return;
    const size = Math.min(37,Math.max(22,14000/(canvas.closest(".zoomed")?.clientWidth || canvas.clientWidth)));
    c.save();
    c.translate(pt[0], pt[1] + pt[2] * 0.19);
    c.scale(clip(pt[2] / 100) * 0.3 + 0.74, clip(pt[2] / 100) * 0.3 + 0.74);
    const pred=S.pred();
    let lost = pred && pred.health[u.id] != null ? u.hp - pred.health[u.id] : 0;
    badge(-27, 0, S.power(show), "#76532c", size);
    badge(26, 0, show.hp, "#912e26", size);
    if (u.foe && !S.plain() && (u.stun || u.root || canvas.clientWidth >= 540 || buttons[u.p]?.classList.contains("focus")))
      badge(27, -43, u.stun ? "×" : u.root ? "⊥" : u.order, "#1a4a65", size * 0.8);
    if (show.shield || S.armor(show)) badge(-27, -32, show.shield + S.armor(show), "#1a4a65", size * 0.86);
    if (lost > 0) badge(-26, show.shield || S.armor(show) ? -57 : -36, "−" + lost, "#992128", size * 0.8);
    c.restore();
  }
  function paintAction(elapsed) {
    const e = anim;
    if (!e) return;
    const u = S.byId(e.id),
      t = elapsed - e.contact;
    let hue = e.magic ? S.color() : u.foe ? "#ff7445" : "#ffdc83";
    if (e.swing && !e.layers) {
      let a = center(e.route.at(-1)),
        b = center(e.target);
      a[1] -= 22;
      b[1] -= 15;
      if (e.far && t < 0 && t > -190) {
        let trail = seq(9).map((i) => {
          let k = clip(1 + (t - i * 6) / 190);
          return [mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.sin(k * PI) * 32];
        });
        let head = trail[0];
        c.save();
        c.translate(...head);
        c.rotate(Math.atan2(head[1] - trail[6][1], head[0] - trail[6][0]));
        stamp("icons", e.magic ? 13 : 12, -14, 0, 66, 42);
        c.restore();
      }
      if (t >= 0 && t < 270) {
        const f = t / 270;
        c.save();
        c.globalAlpha = 1 - f;
        glow(b[0], b[1], 52, hue + "dc");
        stamp("icons", e.far ? 14 : 15, b[0], b[1], 84 + f * 35, 84 + f * 35);
        c.restore();
      }
    }
    let count = {};
    for (let f of e.fx) {
      if (!f.msg) continue;
      let a = center(f.p),
        progress = clip((t - (count[f.p] || 0) * 65) / 350);
      count[f.p] = (count[f.p] || 0) + 1;
      if (progress <= 0 || progress === 1) continue;
      c.save();
      c.globalAlpha = clip((1 - progress) * 3);
      c.font = 'bold 24px "Alegreya", sans-serif';
      c.textAlign = "center";
      c.fillStyle = f.color;
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.translate(a[0], a[1] - 22 - progress * 53);
      c.strokeText(f.msg, 0, 0);
      c.fillText(f.msg, 0, 0);
      c.restore();
    }
  }
  function paintTile(p, time) {
    const b = buttons[p],
      cl = b.classList,
      point = center(p);
    const mark = cl.contains("marked"),
      red = cl.contains("attack") || (!mark && cl.contains("danger")) || cl.contains("impact");
    const highlight = b.matches(":hover,:focus-visible") || cl.contains("focus"),
      selected = cl.contains("selected");
    const color = highlight
      ? "#fff0bf"
      : cl.contains("cast")
        ? "#ffce60"
        : red
          ? "#ff7054"
          : selected
            ? "#ffda79"
            : cl.contains("walk")
              ? "#7feee4"
              : null;
    if (color)
      poly(rect(p, 0.048), color + (red ? "42" : "2b"), color, highlight || selected || red ? 3.4 : 1.75);
    if(cl.contains("cast")){
      const corners=rect(p,.065);
      poly(corners,"#ffc54a36","#ffda78",4);
      for(let i=0;i<4;i++){
        const a=corners[i],toward=j=>a.map((v,k)=>mix(v,corners[(i+j)%4][k],.23));
        line([toward(1),a,toward(3)],"#fff1bf",7);
      }
    }
    if (cl.contains("aim-zone")) poly(rect(p,.065),"#fdbc4c55","#ffc976",4);
    if (cl.contains("aim-point")) poly(rect(p,.035),"#fff0bb22","#fff6d2",6);
    if (mark) {
      poly(rect(p, 0.06), "#ac2c243a", "#ff8e69dd", 3);
      c.save();
      poly(rect(p, 0.06));
      c.clip();
      for (let j = -100; j < 110; j += 23)
        line(
          [
            [point[0] + j - 50, point[1] + 50],
            [point[0] + j + 50, point[1] - 50],
          ],
          "#ff76547a",
          4,
        );
      c.restore();
    }
    if (cl.contains("walk"))
      local(S.tile(p) === "altar" ? project(x(p) + 0.5, y(p) + 0.7, altarHeight) : point, () =>
        stamp("icons", 3, 0, 0, 20, 20),
      );
    if (S.shadows().includes(p))
      local(point, () => {
        glow(0, -6, 50, "#a555e9cc");
        c.globalAlpha = 0.68;
        stamp("actors-e", 8, 0, -6, 60, 65);
      });
  }
  function draw(now) {
    if (!canvas?.isConnected) return;
    const time = reduced.matches ? 0 : now;
    let elapsed = anim ? Math.max(0, now - anim.start)*anim.rate : 0;
    if (anim && (elapsed > anim.duration || reduced.matches)) anim = null;
    c.clearRect(0, 0, W, H);
    c.drawImage(backdrop, 0, 0, W, H);
    scenery(time);
    for (let p of cells) paintTile(p, time);
    if (anim?.layers) spellFX.draw(c, anim, elapsed, standingPoint, true);
    const hover = buttons.findIndex(
      (b) => b.classList.contains("walk") && b.matches(":hover,:focus-visible"),
    );
    if (!S.busy() && hover >= 0 && S.byId(S.selected())?.hp && !anim) {
      let via = {};
      S.reachable(S.byId(S.selected()), via);
      const route = [center(hover)];
      let p = hover;
      while (via[p] != null) {
        p = via[p];
        route.push(center(p));
      }
      c.save();
      c.setLineDash([6, 8]);
      line(route, "#cbefff", 3);
      c.restore();
    }
    let objects = S.units().filter((u) => u.hp || anim?.old[u.id]?.hp).map((u) => pose(u, elapsed));
    for (let p of cells) {
      let t = S.tile(p),
        pt = t === "altar" ? project(x(p) + 0.5, y(p) + 0.26, altarHeight) : center(p);
      if (t !== "floor" && t !== "pit") objects.push({ pt, p, t });
    }
    objects.sort((a, b) => a.pt[1] - b.pt[1] || Number(!!a.u) - Number(!!b.u));
    for (let ob of objects) {
      if (ob.u) puppet(ob, time);
      else prop(ob.p, time);
    }
    if (anim?.layers) spellFX.draw(c, anim, elapsed, standingPoint, false);
    if(anim?.fallen.length && elapsed>=anim.contact){
      const f=clip((elapsed-anim.contact)/440);
      for(const w of anim.fallen){
        const [X,Y]=center(w.p);
        c.save();
        for(let i=0;i<18;i++){
          const dx=Math.cos(i*13.9+w.id)*(13+f*32);
          c.globalAlpha=Math.sin(f*PI)*.86;
          c.fillStyle=i%4?"#f1cb85":"#fdf9dd";
          c.fillRect(X+dx,Y-26-(34+4*(i%9))*f-(i%6)*6,2,3+3*f);
        }
        c.restore();
      }
    }
    for (let ob of objects) if (ob.u) statsOverlay(ob);
    for(const b of canvas.parentElement.querySelectorAll(".ghost")){
      const p=Number(b.parentElement.dataset.a.split("-")[1]);
      local(center(p),()=>{c.globalAlpha=.68;c.translate(0,22);figure({pic:Number(b.dataset.pic)},0,0,0,0,time)});
    }
    paintAction(elapsed);
  }
  let last = 0;
  function loop(now) {
    if (!canvas?.isConnected || document.hidden) return;
    if ((anim || (!dialog.open && !reduced.matches && !enlarged?.open)) && now - last >= (preferences.quality===1 ? (anim?30:85) : anim ? 12 : 38)) {
      last = now;
      draw(now);
    }
    paintId = requestAnimationFrame(loop);
  }
  // Use the actual path (including slides), then animate the hit at contact.
  // Animations are attached to the pieces only, so hit areas never move.
  function flatPieces(board, action) {
    const w = board.clientWidth / 9, h = board.clientHeight / 6;
    const age = Math.max(0, performance.now() - action.start)*action.rate;
    if (age >= action.duration || reduced.matches) return;
    const animate=(node,frames,timing)=>{
      const motion=node.animate(frames,timing);
      motion.playbackRate=action.rate;
      return motion;
    };
    for(const w of action.fallen){
      const cell=board.querySelector('[data-a="'+(source?"fd-":"")+'cell-'+w.p+'"]');
      const ghost=document.createElement("span");
      ghost.className="falling";
      ghost.setAttribute("aria-hidden","true");
      ghost.innerHTML=S.portrait(w);
      cell.append(ghost);
      animate(ghost,[{opacity:.95},{opacity:0,translate:"0 -32%",filter:"sepia(1) brightness(2)"}],
       {delay:action.contact-age,duration:410,fill:"both"}).onfinish=()=>ghost.remove();
    }
    if(source && action.swing && action.far){
      const p=action.old[action.id].p,q=action.target;
      const ray=document.createElement("i");
      ray.className="fd-bolt";
      board.querySelector('[data-a="fd-cell-'+p+'"]').append(ray);
      const dx=(x(q)-x(p))*w,dy=(y(q)-y(p))*h;
      animate(ray,[{translate:"0 0"},{translate:dx/2+"px "+(dy/2-12)+"px"},{translate:dx+"px "+dy+"px"}],
        {delay:action.contact-age-230,duration:230,fill:"none"}).onfinish=()=>ray.remove();
    }
    for (const u of S.alive()) {
      const node = board.querySelector('[data-piece="' + u.id + '"]');
      if (!node) continue;
      const prev = action.old[u.id];
      const actor = u.id === action.id;
      const delay = action.contact - age;
      const options = {duration:220,delay,fill:"backwards",easing:"ease-out"};
      if (!prev) {
        animate(node,[{opacity:0,scale:.7},{opacity:1,scale:1}],options);
        continue;
      }
      if (u.p !== prev.p) {
        const path = actor && action.run ? action.route : [prev.p, u.p];
        const frames = path.map(p => ({
          translate: (x(p)-x(u.p))*w + "px " + (y(p)-y(u.p))*h + "px",
        }));
        node.classList.add("moving");
        const motion = animate(node,action.warp?[{opacity:0,filter:"brightness(3)"},{opacity:1}]:frames, actor && action.run ?
          {duration:action.run,delay:-age,easing:"ease-in-out",fill:"backwards"} : options);
        motion.onfinish = () => node.classList.remove("moving");
      }
      if (actor && action.swing && !action.magic) {
        const distance = Math.max(1, dist(u.p,action.target));
        const lunge = (x(action.target)-x(u.p))*w*.24/distance + "px " +
          (y(action.target)-y(u.p))*h*.24/distance + "px";
        animate(node,[{transform:"none"},{transform:"translate(" + lunge.replace(" ",",") + ")",offset:.52},
          {transform:"none"}], {duration:310,delay:delay-160});
      }
      if (u.hp + u.shield < prev.hp + prev.shield) {
        animate(node.querySelector(".art"),[{filter:"brightness(2) saturate(.4)",scale:.84},
          {filter:"brightness(1.14) contrast(1.1)",scale:1}],{...options, fill:"none"});
      }
    }
  }
  // In top view the same effects are projected onto square tiles.
  function flatEffects(board, action) {
    const layer = document.createElement("canvas");
    layer.width = 900;
    layer.height = 600;
    layer.className = "flat-effects";
    layer.setAttribute("aria-hidden", "true");
    board.append(layer);
    const ctx = layer.getContext("2d");
    const pos = (p) => [100 * x(p) + 50, 100 * y(p) + 50, 100];
    function frame(now) {
      const elapsed = (now - action.start)*action.rate;
      if (!layer.isConnected || elapsed > action.duration || reduced.matches) {
        layer.remove();
        if (anim === action) anim = null;
        return;
      }
      ctx.clearRect(0, 0, 900, 600);
      spellFX.draw(ctx, action, elapsed, pos, true, true);
      spellFX.draw(ctx, action, elapsed, pos, false, true);
      paintId = requestAnimationFrame(frame);
    }
    frame(performance.now());
  }
  function refresh() {
    cancelAnimationFrame(paintId);
    const previous=canvas;
    canvas = document.querySelector(".arena canvas");
    if(canvas && previous && canvas!==previous){
      canvas.replaceWith(previous);
      canvas=previous;
    }
    H=portraitView.matches?(source&&innerHeight>=730?900:720):575;
    if (!canvas) {
      const board = document.querySelector(".combat .board");
      if (board && anim && !enabled && scene === S.scene()) {
        flatPieces(board, anim);
        if (anim.layers) flatEffects(board, anim);
        return;
      }
      scene = board ? S.scene() : null;
      anim = null;
      buttons = null;
      c = null;
      return;
    }
    canvas.parentElement.classList.toggle("waiting", !ready);
    if (!ready) { warmUp(); return; }
    if (scene !== S.scene()) {
      scene = S.scene();
      anim = null;
    }
    const q=preferences.quality;
    const density=q===1 ? .85 : q===2 ? 1.75 : Math.max(1,Math.min(1.45,Math.min(innerWidth,innerHeight*1.55)*devicePixelRatio/W));
    const w=Math.round(W*density),h=Math.round(H*density);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    c = canvas.getContext("2d");
    c.setTransform(density,0,0,density,0,0);
    c.lineJoin = "round";
    c.lineCap = "round";
    buttons = Array.from(document.querySelectorAll(".arena button"));
    for (let p of cells) {
      let b = buttons[p],
        u = S.at(p);
      footprint(b, p);
      if(!b.hasAttribute("aria-label"))b.setAttribute(
        "aria-label",
        (u ? u.name + ", " + u.hp + " ОЗ, " : "") +
          S.ground(p) +
          ", " +
          (x(p) + 1) +
          " × " +
          (y(p) + 1),
      );
    }
    const key = H + ":" + S.land() + ":" + S.terrain().join(",");
    if (textureKey !== key) {
      backdrop = floorTexture();
      textureKey = key;
    }
    draw(performance.now());
    paintId = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) cancelAnimationFrame(paintId); else if (canvas?.isConnected) refresh(); });
  function toggle() {
    anim = null;
    enabled = !enabled;
    try {
      localStorage.setItem("godfall-camera", enabled ? "depth" : "flat");
    } catch {}
  }
  return {
    get contactDelay() {
      return anim && !reduced.matches ? Math.max(0, anim.contact/anim.rate + anim.start - performance.now()) : 0;
    },
    get impactDelay() {
      return enabled ? 0 : this.contactDelay;
    },
    get enabled() {
      return enabled;
    },
    toggle,
    use(next) {
      if (source !== next) anim = pending = null;
      source = next;
    },
    warmUp,
    refresh,
    beginAction,
    finishAction,
  };
})();
