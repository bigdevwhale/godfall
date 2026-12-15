"use strict";
// Coordinates are in hundredths of a tile. Projection comes from the current camera.
// All particle art is sampled from the painted sheet. No run RNG is used.
const spellFX = (() => {
  const sheet = document.getElementById("sorcery");
  const sigil = 0,
    mist = 1,
    barrier = 2,
    rays = 3,
    flame = 4,
    bolt = 5,
    slash = 6,
    ice = 7,
    vines = 8,
    leaves = 9,
    blood = 10,
    gate = 11,
    sparks = 12,
    poison = 13,
    skull = 14,
    blast = 15;
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  // Snapshots survive removal from the hand, death, displacement and changes of terrain.
  function plan(action) {
    const { card, target, old, id } = action,
      from = old[id].p,
      effect = cards[card][3];
    const layers = [];
    function pulse(pos, frame, at = 0, life = 410, width = 100, opts = {}) {
      layers.push({ pos, frame, at, life, width, ...opts });
    }
    function ring(p, frame = sigil, t = 0, size = 115) {
      pulse(p, frame, t, 580, size, {
        floor: true,
        spin: frame === sigil ? 0.65 : frame === gate ? 2.9 : 0,
        expand: frame === blast ? 0.75 : 0.26,
      });
    }
    function rise(p, frame, t = 0, size = 106) {
      pulse(p, frame, t, 475, size, { rise: 35, expand: 0.2 });
    }
    function travel(a, b, frame, t, life, size, arc = 20) {
      if (a !== b) pulse(a, frame, t, life, size, { to: b, arc, spin: 1.55 });
    }
    const allies = old.filter((v) => v.hp && !v.foe),
      enemies = old.filter((v) => v.hp && v.foe);
    const hits = enemies.filter((v) => v.hp + v.shield > B.units[v.id].hp + B.units[v.id].shield);
    const changed = cells.filter((p) => action.floor[p] !== tile(p));
    const delay = (p) => Math.min(180, dist(p, target) * 40);
    switch (effect) {
      case "summon":
      case "twins":
        B.units
          .slice(old.length)
          .filter((u) => u.summon)
          .forEach((u, i) => {
            ring(u.p, sigil, -210 + i * 50, 146);
            rise(u.p, mist, -100 + i * 55, 150);
            pulse(u.p, sparks, 70 + i * 55, 380, 78, { rise: 38 });
          });
        break;
      case "ward":
      case "rally":
        for (const v of effect === "ward" ? [{ p: target }] : allies) {
          const t = delay(v.p);
          ring(v.p, sigil, t - 145, 102);
          pulse(v.p, barrier, t - 90, 630, 144, { expand: 0.48, rise: 12 });
          pulse(v.p, sparks, t + 30, 370, 125, { rise: 18, alpha: 0.8 });
        }
        break;
      case "heal":
      case "cure":
        for (const v of effect === "heal" ? [{ p: target }] : allies) {
          const t = delay(v.p);
          rise(v.p, leaves, t - 90, 130);
          pulse(v.p, rays, t, 490, 80, { rise: 38 });
        }
        break;
      case "again":
      case "buff":
        ring(target, sigil, -180);
        rise(target, rays, -65);
        pulse(target, effect === "again" ? sparks : slash, 55, 285, 88, { spin: 0.45 });
        break;
      case "jump":
      case "swap":
      case "shade":
        for (const p of new Set(effect === "shade" ? [target] : [from, target])) {
          ring(p, gate, -230, 155);
          rise(p, mist, p === from ? -200 : -40, 95);
        }
        if (effect !== "shade") travel(from, target, gate, -215, 310, 47, 0);
        break;
      case "line":
        for (const p of cells.filter((p) => y(p) === y(target))) {
          pulse(p, slash, Math.abs(x(p) - x(target)) * 36 - 50, 260, 116, { tilt: 0.52 });
        }
        break;
      case "wave":
      case "vines":
        for (const v of enemies) {
          const t = delay(v.p);
          const frame =
            effect === "vines"
              ? vines
              : card === 47
                ? bolt
                : card === 79
                  ? rays
                  : card === 18
                    ? skull
                    : poison;
          rise(v.p, frame, t - 40, 107);
          if (effect === "wave") ring(v.p, blast, t, 77);
        }
        break;
      case "area":
      case "corpse": {
        const frame =
          effect === "corpse"
            ? skull
            : card === 26
              ? poison
              : card === 43
                ? bolt
                : card === 51
                  ? sparks
                  : rays;
        if (card === 3 || card === 72) ring(target, sigil, -275, 268);
        if (card === 72) travel(from, target, sigil, -270, 300, 75, 37);
        const spread = around(target);
        for (const p of spread) {
          // A low pulse across the footprint, with upright accents on actual victims.
          pulse(
            p,
            frame === poison ? poison : frame === bolt ? ice : sparks,
            p === target ? -90 : 40,
            440,
            108,
            { floor: true, alpha: 0.84, expand: 0.62 },
          );
        }
        ring(target, frame === poison ? gate : blast, -45, 262);
        pulse(target, frame, -115, 605, 168, { rise: 46, expand: 0.31 });
        for (const v of hits) if (v.p !== target) rise(v.p, frame, 45, 136);
        break;
      }
      case "burn":
        travel(from, target, flame, -260, 290, 56, 45);
        ring(target, blast, -40);
        rise(target, flame, -35, 147);
        break;
      case "root":
      case "thorns":
      case "graves":
        for (const p of effect === "root" ? [target] : [...new Set([target, ...changed])])
          rise(p, effect === "graves" ? skull : vines, delay(p) - 95);
        break;
      case "drain":
      case "leech":
      case "devour":
      case "blood":
        rise(target, effect === "devour" ? skull : blood, -100);
        if (effect === "blood") rise(from, mist, 95, 84);
        else {
          for (let i = 0; i < 3; i++) travel(target, from, blood, 15 + i * 44, 280, 52 - i * 6, 42 - i * 15);
          rise(from, leaves, 240, 78);
        }
        break;
      case "push":
      case "pull": {
        const victim = old.find((v) => v.hp && v.p === target),
          dest = victim ? B.units[victim.id].p : target;
        travel(
          effect === "push" ? from : target,
          effect === "push" ? target : from,
          sparks,
          -210,
          235,
          60,
          8,
        );
        pulse(target, slash, -55, 250, 103, { tilt: effect === "push" ? 0 : 1.65 });
        ring(dest, blast, 110, 91);
        break;
      }
      case "kill":
        rise(target, skull, -90, 120);
        pulse(target, slash, 10, 290, 135);
        break;
      case "crush":
      case "stop":
        pulse(target, card === 58 ? bolt : card === 39 ? gate : ice, -105, 425, 136, {
          spin: card === 39 ? 1.2 : 0,
        });
        ring(target, blast, 0, 85);
        break;
      case "wall":
        ring(target, blast, -75);
        rise(target, sparks, 0);
        break;
      case "hit":
        travel(from, target, card === 52 ? ice : gate, -255, 285, 50, 24);
        pulse(target, card === 52 ? ice : slash, -45, 355, 114);
        break;
    }
    return layers;
  }
  function draw(ctx, action, elapsed, projectTile, ground, flat = false) {
    if (!sheet.naturalWidth) return;
    const w = sheet.naturalWidth / 4,
      h = sheet.naturalHeight / 4;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const a of action.layers) {
      if (!!a.floor !== ground) continue;
      const t = (elapsed - action.contact - a.at) / a.life;
      if (t < 0 || t >= 1) continue;
      const k = 1 - (1 - t) ** 3;
      let [x, y, px] = projectTile(a.pos);
      if (a.to != null) {
        const [tx, ty, sz] = projectTile(a.to);
        x += (tx - x) * t;
        y += (ty - y) * t - Math.sin(Math.PI * t) * a.arc;
        px += (sz - px) * t;
      }
      const scale = px / 100,
        size = a.width * scale * (1 - (a.expand || 0) * (1 - k));
      y += scale * (ground ? (flat ? 0 : 18) : (flat ? 6 : -9) - (a.rise || 0) * t);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = (a.alpha ?? 0.96) * clamp(t * 6) * clamp((1 - t) * 2.1);
      if (ground && !flat) ctx.scale(1, 0.55);
      ctx.rotate((a.tilt || 0) + (a.spin || 0) * t);
      ctx.drawImage(
        sheet,
        (a.frame % 4) * w + 3,
        Math.floor(a.frame / 4) * h + 3,
        w - 6,
        h - 6,
        -size / 2,
        -size / 2,
        size,
        size,
      );
      ctx.restore();
    }
    ctx.restore();
  }
  return { plan, draw };
})();
