import * as THREE from 'three';

// Original, code-authored miniature models. Geometry and materials are shared;
// callers can remove groups without disposing their shared mesh resources.
const materials = new Map();
const geometries = new Map();
const C = {
  wood: '#80563d', dark: '#503a30', plank: '#bd9062', straw: '#dbaa60',
  cream: '#f5e6bd', stone: '#98aaa0', teal: '#479c8a', roof: '#d78259',
  leaf: '#467c52', lightLeaf: '#78a55b', coral: '#d97d65', water: '#63c5cb',
};

function mat(color, extra = {}) {
  const key = JSON.stringify([color, extra]);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: .87, flatShading: true, ...extra }));
  return materials.get(key);
}
function geo(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}
function mesh(g, color, parent, x = 0, y = 0, z = 0, extra) {
  const m = new THREE.Mesh(g, mat(color, extra));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function box(p, c, w, h, d, x = 0, y = 0, z = 0) {
  const m = mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), c, p, x, y, z);
  m.scale.set(w, h, d); return m;
}
function cyl(p, c, r, h, x = 0, y = 0, z = 0, top = r, sides = 8) {
  return mesh(geo(`c:${r}:${top}:${h}:${sides}`, () => new THREE.CylinderGeometry(top, r, h, sides)), c, p, x, y, z);
}
function ball(p, c, r, x = 0, y = 0, z = 0, detail = 0) {
  const m = mesh(geo(`ico:${detail}`, () => new THREE.IcosahedronGeometry(1, detail)), c, p, x, y, z);
  m.scale.setScalar(r); return m;
}
function beam(p, c, a, b, width = .07) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const m = box(p, c, width, start.distanceTo(end), width);
  m.position.copy(start).add(end).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
  return m;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g;
}
function rng(seed) {
  let t = (Number(seed) || 1) >>> 0;
  return () => { t += 0x6D2B79F5; let v = t; v = Math.imul(v ^ v >>> 15, v | 1); v ^= v + Math.imul(v ^ v >>> 7, v | 61); return ((v ^ v >>> 14) >>> 0) / 4294967296; };
}
function roof(p, color, w = 2, d = 1.8, y = 1.25, rise = .7) {
  const g = group(p, 0, y, 0);
  const slope = Math.atan2(rise, w / 2), length = Math.hypot(w / 2, rise);
  for (const side of [-1, 1]) {
    const slab = box(g, color, length + .15, .1, d, side * w / 4, rise / 2, 0);
    slab.rotation.z = -side * slope;
    for (let i = 0; i < 5; i++) {
      const rib = box(g, C.straw, length + .2, .035, .035, side * w / 4, rise / 2 + .065, (i - 2) * d / 5);
      rib.rotation.z = -side * slope;
    }
  }
  box(g, C.dark, .1, .1, d + .1, 0, rise + .04, 0);
  for (const z of [-d / 2, d / 2]) {
    beam(g, C.wood, [-w / 2, 0, z], [0, rise, z]);
    beam(g, C.wood, [0, rise, z], [w / 2, 0, z]);
  }
  return g;
}
function window(p, x, y, z, size = .32) {
  box(p, C.dark, size + .09, size + .09, .045, x, y, z);
  const glass = box(p, '#f5cf80', size, size, .055, x, y, z + .01);
  glass.material = mat('#f5cf80', { emissive: '#ffb750', emissiveIntensity: .18 });
  (p.userData.windows ||= []).push(glass);
  box(p, C.wood, .035, size, .07, x, y, z + .02);
  box(p, C.wood, size, .035, .07, x, y, z + .02);
  box(p, C.plank, size + .14, .065, .16, x, y - size / 2 - .04, z + .05);
}
function pot(p, x, z, color = C.coral, flowers = true) {
  cyl(p, color, .18, .27, x, .15, z, .23);
  cyl(p, C.dark, .18, .035, x, .29, z, .18);
  if (flowers) {
    ball(p, C.leaf, .18, x, .43, z);
    ball(p, '#f2bb65', .065, x + .1, .52, z + .03);
    ball(p, '#e6868b', .065, x - .08, .48, z + .08);
  }
}
function crate(p, x, z, y = .22) {
  box(p, C.plank, .4, .4, .4, x, y, z);
  box(p, C.wood, .44, .055, .44, x, y + .16, z);
  box(p, C.wood, .44, .055, .44, x, y - .16, z);
}
function houseShell(g, { color = C.cream, roofColor = C.roof, w = 1.7, d = 1.5, h = 1.15 } = {}) {
  box(g, C.stone, w + .14, .15, d + .14, 0, .08, 0);
  box(g, color, w, h, d, 0, h / 2 + .15, 0);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) box(g, C.wood, .085, h + .04, .085, x, h / 2 + .15, z);
  box(g, C.wood, w + .08, .08, d + .06, 0, .3, 0);
  roof(g, roofColor, w + .4, d + .4, h + .13, .62);
  box(g, C.dark, .43, .78, .045, -.34, .55, d / 2 + .03);
  box(g, C.plank, .34, .7, .05, -.34, .52, d / 2 + .055);
  ball(g, '#d8bc6d', .035, -.23, .52, d / 2 + .1);
  box(g, C.stone, .6, .12, .35, -.34, .08, d / 2 + .19);
  window(g, .4, .86, d / 2 + .035);
  return g;
}

/** Models use +Z as front; ground level is Y=0. No textures or network requests. */
export function createBuilding(type = 'hut') {
  const g = new THREE.Group(); g.name = `building:${type}`; g.userData.type = type;
  switch (type) {
    case 'house': case 'hut': {
      houseShell(g, { roofColor: type === 'house' ? C.teal : C.straw });
      pot(g, .9, .68);
      box(g, C.plank, .48, .07, .34, -.9, .35, .5);
      break;
    }
    case 'farm': case 'orchard': {
      box(g, '#92674a', 2.15, .1, 1.85, 0, .04, 0);
      for (const x of [-1.05, 1.05]) box(g, C.plank, .08, .16, 1.95, x, .1, 0);
      for (const z of [-.94, .94]) box(g, C.plank, 2.15, .16, .08, 0, .1, z);
      for (let row = 0; row < 3; row++) {
        box(g, '#6b4d37', 1.9, .1, .22, 0, .11, (row - 1) * .52);
        for (let col = 0; col < 5; col++) {
          const x = (col - 2) * .36, z = (row - 1) * .52;
          const leaf = ball(g, row === 1 ? '#8da85b' : '#568856', .16, x, .25, z); leaf.scale.y *= .7;
          if (row !== 1) ball(g, row === 0 ? '#e7af54' : '#d97c55', .07, x + .04, .28, z + .09);
        }
      }
      beam(g, C.wood, [.87, .1, -.78], [.87, 1, -.78]);
      box(g, C.cream, .38, .26, .035, .87, .85, -.78);
      break;
    }
    case 'fishery': case 'dock': {
      for (let i = 0; i < 8; i++) box(g, i % 2 ? C.plank : '#cb9d68', 1.65, .1, .25, 0, .32, (i - 3.5) * .26);
      for (const x of [-.73, .73]) for (const z of [-.85, .85]) cyl(g, C.wood, .085, .85, x, .38, z);
      for (const x of [-.73, .73]) beam(g, C.wood, [x, .78, -.85], [x, .78, .85], .055);
      roof(g, C.teal, 1.8, 1.15, 1.45, .45).position.z = -.46;
      for (const x of [-.68, .68]) box(g, C.wood, .08, 1.1, .08, x, .9, -.8);
      cyl(g, C.plank, .23, .42, .42, .59, .62, .23);
      cyl(g, C.dark, .19, .03, .42, .81, .62, .19);
      beam(g, C.dark, [-.4, .4, .8], [-.4, 1.6, 1.4], .04);
      beam(g, '#e6dcc2', [-.4, 1.6, 1.4], [-.4, .1, 1.5], .012);
      break;
    }
    case 'workshop': {
      houseShell(g, { color: '#e0b982', roofColor: '#748e8d' });
      box(g, C.plank, 1.3, .11, .5, 0, .56, 1.05);
      for (const x of [-.5, .5]) box(g, C.wood, .08, .5, .36, x, .25, 1.05);
      box(g, '#687779', .26, .15, .16, -.3, .69, 1.03);
      beam(g, C.dark, [.13, .63, .91], [.45, .7, 1.11], .05);
      box(g, '#a1a9a0', .15, .12, .1, .45, .7, 1.11);
      crate(g, -1.03, -.4);
      break;
    }
    case 'well': {
      cyl(g, '#a3aaa0', .64, .62, 0, .31, 0, .64, 12);
      cyl(g, '#405f68', .48, .04, 0, .63, 0, .48, 12);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const b = box(g, i % 2 ? '#c4c6af' : '#afb9a7', .42, .17, .23, Math.sin(a) * .59, .68, Math.cos(a) * .59);
        b.rotation.y = a;
      }
      for (const x of [-.61, .61]) box(g, C.wood, .1, 1.5, .1, x, .85, 0);
      roof(g, C.roof, 1.55, 1.2, 1.65, .42);
      const spindle = cyl(g, C.plank, .09, 1.3, 0, 1.2, 0); spindle.rotation.z = Math.PI / 2;
      beam(g, '#e0c99e', [0, 1.2, 0], [0, .69, 0], .022);
      cyl(g, C.plank, .15, .23, .85, .13, .3, .18);
      break;
    }
    case 'clinic': {
      houseShell(g, { color: '#e8e5cd', roofColor: '#6e9b83' });
      box(g, '#f6ebd0', .39, .4, .05, -.34, 1.34, .79);
      box(g, '#d47765', .08, .28, .06, -.34, 1.34, .83);
      box(g, '#d47765', .26, .08, .06, -.34, 1.34, .83);
      pot(g, -.94, .54, C.teal); pot(g, .95, .49, C.coral);
      break;
    }
    case 'school': {
      houseShell(g, { color: '#efd8a5', roofColor: '#657f9a' });
      box(g, C.plank, .7, .37, .06, .05, 1.43, .8);
      box(g, '#527a66', .59, .27, .065, .05, 1.43, .84);
      for (let i = 0; i < 3; i++) box(g, C.cream, .3 - i * .05, .018, .01, -.04, 1.48 - i * .07, .88);
      box(g, C.plank, .9, .07, .27, .1, .31, 1.13);
      for (const x of [-.25, .45]) box(g, C.wood, .08, .28, .2, x, .14, 1.13);
      break;
    }
    case 'kitchen': {
      houseShell(g, { color: '#e4b58d', roofColor: C.coral });
      box(g, '#aa9d89', .37, 1.1, .42, .51, 1.68, -.35);
      box(g, '#d1c6a9', .47, .14, .5, .51, 2.26, -.35);
      box(g, '#4b5149', .3, .025, .31, .51, 2.34, -.35);
      g.userData.smokeOrigin = new THREE.Vector3(.51, 2.4, -.35);
      cyl(g, '#9a7654', .3, .17, .93, .14, .67, .33);
      for (let i = 0; i < 3; i++) { const loaf = ball(g, '#d9a15c', .12, .84 + i * .1, .28, .68); loaf.scale.z *= 1.5; }
      break;
    }
    case 'lantern': {
      cyl(g, C.stone, .26, .12, 0, .06, 0, .26);
      box(g, C.wood, .09, 1.55, .09, 0, .8, 0);
      box(g, C.dark, .5, .07, .09, .17, 1.57, 0);
      box(g, C.dark, .25, .34, .25, .35, 1.29, 0);
      const glow = mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), '#ffe3a2', g, .35, 1.29, .01, { emissive: '#ffad3c', emissiveIntensity: .5 });
      glow.scale.set(.19, .25, .27); g.userData.glow = glow;
      cyl(g, C.teal, .2, .17, .35, 1.54, 0, 0, 4).rotation.y = Math.PI / 4;
      break;
    }
    case 'garden': {
      cyl(g, '#8f9e70', 1.05, .06, 0, .03, 0, 1.05, 12);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ball(g, C.stone, .13, Math.sin(a) * .94, .1, Math.cos(a) * .94);
        ball(g, i % 2 ? C.lightLeaf : C.leaf, .23, Math.sin(a) * .65, .23, Math.cos(a) * .65);
        ball(g, ['#f4c366', '#e39392', '#b5a2c3'][i % 3], .09, Math.sin(a) * .65, .43, Math.cos(a) * .65);
      }
      box(g, C.plank, .85, .08, .3, 0, .36, .18);
      for (const x of [-.3, .3]) box(g, C.wood, .08, .33, .23, x, .17, .18);
      break;
    }
    case 'coop': {
      houseShell(g, { color: '#d3aa73', roofColor: '#b96d53', w: 1.2, d: 1, h: .72 });
      for (const x of [-.98, .98]) for (const z of [-.8, .9]) box(g, C.plank, .08, .63, .08, x, .32, z);
      for (const x of [-.98, .98]) for (const y of [.25, .5]) box(g, C.plank, .045, .055, 1.7, x, y, .05);
      for (const y of [.25, .5]) box(g, C.plank, 2, .055, .045, 0, y, .9);
      const ramp = box(g, C.plank, .37, .045, .6, -.3, .14, .8); ramp.rotation.x = .35;
      break;
    }
    case 'observatory': {
      cyl(g, '#d3ccb3', .87, 1.3, 0, .65, 0, .78, 10);
      cyl(g, C.plank, 1, .12, 0, 1.32, 0, 1, 10);
      cyl(g, C.teal, 1.04, .72, 0, 1.74, 0, .15, 10);
      cyl(g, '#d6b767', .1, .4, 0, 2.24, 0, 0, 8);
      box(g, C.dark, .4, .7, .06, 0, .36, .84);
      for (const x of [-.45, .45]) window(g, x, .92, .68, .23);
      const telescope = group(g, .65, 1.55, .48); telescope.rotation.x = .95; telescope.rotation.z = -.6;
      cyl(telescope, '#d5b36b', .12, .65, 0, .1, 0, .17);
      cyl(telescope, '#415e66', .14, .035, 0, .44, 0, .14);
      break;
    }
    case 'bridge': {
      for (let i = 0; i < 10; i++) box(g, C.plank, 1.15, .09, .24, 0, .21 + Math.sin(i / 9 * Math.PI) * .24, (i - 4.5) * .25);
      for (const x of [-.57, .57]) {
        for (const z of [-1.13, 0, 1.13]) box(g, C.wood, .075, .8, .075, x, .55, z);
        beam(g, C.wood, [x, .84, -1.13], [x, 1.02, 0]);
        beam(g, C.wood, [x, 1.02, 0], [x, .84, 1.13]);
      }
      break;
    }
    case 'campfire': case 'fire': {
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ball(g, C.stone, .15, Math.sin(a) * .48, .1, Math.cos(a) * .48); }
      for (let i = 0; i < 3; i++) { const log = cyl(g, C.wood, .08, .7, 0, .18, 0); log.rotation.z = Math.PI / 2; log.rotation.y = i * Math.PI / 3; }
      const flame = ball(g, '#ffb83f', .25, 0, .4, 0); flame.scale.y *= 1.8; flame.material = mat('#ffb83f', { emissive: '#ff6b20', emissiveIntensity: .8 });
      g.userData.flame = flame;
      break;
    }
    default: houseShell(g);
  }
  return g;
}

/** Compact active construction marker, with eleven shared-geometry meshes. */
export function createConstructionSite(radius = 1.3) {
  const g = new THREE.Group(); g.name = 'construction-site';
  const r = Math.max(.4, Number(radius) || 1.3);
  box(g, '#a6afa0', r * 1.8, .09, r * 1.8, 0, .045, 0);
  for (const x of [-r * .9, r * .9]) for (const z of [-r * .9, r * .9]) {
    box(g, C.wood, .075, .75, .075, x, .375, z);
  }
  for (const x of [-r * .9, r * .9]) {
    box(g, C.plank, .055, .07, r * 1.8, x, .64, 0);
  }
  const plankA = box(g, C.plank, r * .9, .065, .17, 0, .14, r * .5); plankA.rotation.y = .12;
  const plankB = box(g, '#d1a778', r * .85, .065, .17, 0, .21, r * .5); plankB.rotation.y = -.07;
  box(g, '#8d9d94', .25, .15, .24, -r * .48, .17, -r * .4);
  box(g, '#b4bca8', .23, .14, .22, -r * .55, .31, -r * .37);
  return g;
}

function addWorkProp(villager, job) {
  const supported = ['forage', 'heal', 'farm', 'wood', 'stone', 'build', 'research', 'fish', 'craft'];
  if (!supported.includes(job)) return;
  const prop = group(villager.userData.rightArm, .01, -.25, .035);
  prop.name = `work-prop:${job}`; villager.userData.workProp = prop;
  if (['forage', 'heal', 'farm'].includes(job)) {
    // The handle meets the palm; the little open basket hangs below it.
    cyl(prop, '#b48a51', .11, .17, .045, -.14, 0, .14, 8);
    cyl(prop, '#67583a', .115, .018, .045, -.047, 0, .115, 8);
    for (const y of [-.19, -.13, -.07]) cyl(prop, '#d4b779', .119 + (y + .19) * .12, .018, .045, y, 0, .119 + (y + .19) * .12, 8);
    beam(prop, '#cead72', [-.06, -.05, 0], [-.03, .05, 0], .025);
    beam(prop, '#cead72', [-.03, .05, 0], [.15, -.05, 0], .025);
    const produceColor = job === 'heal' ? '#83a764' : job === 'farm' ? '#d8a456' : '#c77963';
    ball(prop, produceColor, .055, 0, -.025, .025);
    ball(prop, job === 'heal' ? '#c4afce' : '#dbaa60', .045, .09, -.025, -.025);
  } else if (job === 'research') {
    box(prop, '#526f85', .2, .26, .065, .03, 0, .07);
    box(prop, '#eee0bb', .165, .22, .07, .04, 0, .075);
    box(prop, '#526f85', .2, .26, .015, .03, 0, .12);
    box(prop, '#d9b66c', .08, .025, .008, .03, .04, .13);
    prop.rotation.x = -.3;
  } else if (job === 'fish') {
    beam(prop, '#b99560', [0, -.08, -.08], [0, .57, .54], .022);
    beam(prop, '#e4deba', [0, .57, .54], [0, .5, .72], .007);
    beam(prop, '#e4deba', [0, .5, .72], [0, -.14, .72], .007);
    ball(prop, '#c9785b', .025, 0, -.08, .72);
  } else {
    box(prop, C.plank, .035, .43, .035, 0, .06, .04);
    if (job === 'wood') {
      box(prop, '#818f94', .18, .14, .045, .055, .25, .04);
      box(prop, '#c0c8bb', .035, .16, .05, .15, .25, .04);
    } else if (job === 'stone') {
      beam(prop, '#8b9a9b', [-.17, .18, .04], [0, .26, .04], .045);
      beam(prop, '#8b9a9b', [0, .26, .04], [.17, .18, .04], .045);
    } else if (job === 'build') {
      box(prop, C.wood, .22, .11, .11, 0, .24, .04);
      box(prop, '#d4ad72', .04, .12, .12, -.11, .24, .04);
    } else {
      const head = cyl(prop, '#9aaaa6', .085, .045, 0, .25, .04, .085, 6);
      head.rotation.x = Math.PI / 2;
      box(prop, '#536a67', .045, .06, .049, 0, .28, .04);
    }
  }
}

/** A small articulated person. Joint pivots are exposed for walk/work animation. */
export function createVillager(v = {}) {
  const g = new THREE.Group(); g.name = `villager:${v.id || v.name || ''}`;
  const skin = v.skin || '#c98c67', hair = v.hair || '#49372e', shirt = v.color || '#78aba2';
  const hips = group(g, 0, .34, 0);
  for (const [name, x] of [['leftLeg', -.085], ['rightLeg', .085]]) {
    const joint = group(hips, x, 0, 0); g.userData[name] = joint;
    box(joint, '#72604a', .12, .21, .14, 0, -.085, 0);
    box(joint, skin, .105, .1, .115, 0, -.23, 0);
    box(joint, '#5f4938', .13, .055, .19, 0, -.29, .025);
  }
  const body = cyl(g, shirt, .165, .32, 0, .51, 0, .145, 8);
  box(g, '#ede1b5', .3, .04, .22, 0, .365, 0);
  for (const [name, x] of [['leftArm', -.19], ['rightArm', .19]]) {
    const joint = group(g, x, .64, 0); g.userData[name] = joint;
    cyl(joint, shirt, .065, .12, 0, -.035, 0, .065, 6);
    cyl(joint, skin, .05, .17, 0, -.16, 0, .055, 6);
    ball(joint, skin, .056, 0, -.26, 0);
  }
  const head = group(g, 0, .79, 0); g.userData.head = head;
  ball(head, skin, .185, 0, .035, 0, 1).scale.multiply(new THREE.Vector3(1, 1.06, .92));
  const cap = ball(head, hair, .19, 0, .115, -.025, 1); cap.scale.multiply(new THREE.Vector3(1.04, .7, 1));
  box(head, hair, .29, .09, .08, 0, .12, .125);
  for (const x of [-.065, .065]) ball(head, '#33372f', .019, x, .05, .16);
  ball(head, skin, .033, 0, .005, .177);
  box(head, '#a76652', .05, .012, .014, 0, -.048, .162);
  ball(head, skin, .038, -.177, .03, 0); ball(head, skin, .038, .177, .03, 0);
  g.userData.body = body;
  addWorkProp(g, v.job);
  if (v.age != null && v.age < 16) g.scale.setScalar(.65);
  return g;
}

function palmLeafGeometry() {
  const vertices = new Float32Array([
    0, 0, 0, -.22, .06, .48, .22, .06, .48,
    -.22, .06, .48, -.14, -.11, 1.03, .14, -.11, 1.03,
    -.22, .06, .48, .14, -.11, 1.03, .22, .06, .48,
    -.14, -.11, 1.03, 0, -.43, 1.45, .14, -.11, 1.03,
  ]);
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3)); geometry.computeVertexNormals(); return geometry;
}
export function createTree(kind = 'palm', seed = 1) {
  const g = new THREE.Group(), random = rng(seed); g.name = `tree:${kind}`;
  const h = 1.55 + random() * .7;
  if (kind === 'palm') {
    for (let i = 0; i < 3; i++) {
      const segment = cyl(g, i % 2 ? '#ab895f' : '#92724d', .1 - i * .012, h / 3 + .08, i * .08, h * (i + .5) / 3, 0, .075 - i * .008, 6);
      segment.rotation.z = -.12;
    }
    const crown = group(g, .2, h, 0); g.userData.crown = crown;
    for (let i = 0; i < 6; i++) {
      const leaf = mesh(geo('palm-leaf', palmLeafGeometry), i % 2 ? '#528954' : '#6e9e58', crown, 0, 0, 0, { side: THREE.DoubleSide });
      leaf.rotation.y = i * Math.PI / 3 + random() * .15;
      leaf.rotation.x = -.1 + random() * .2;
      leaf.scale.setScalar(.85 + random() * .2);
    }
    for (let i = 0; i < 2; i++) ball(crown, '#956745', .12, (i ? 1 : -1) * .13, -.12, .05);
  } else {
    cyl(g, '#826247', .14, h * .7, 0, h * .35, 0, .085, 7);
    beam(g, '#826247', [0, h * .4, 0], [.4, h * .7, .1], .1);
    const crown = group(g, 0, h * .75, 0); g.userData.crown = crown;
    ball(crown, kind === 'fruit' ? '#6c9358' : C.leaf, .65, 0, .1, 0, 1);
    ball(crown, C.lightLeaf, .48, -.35, .27, .1, 1);
    ball(crown, '#598551', .47, .34, -.04, .15, 1);
    if (kind === 'fruit' || kind === 'orchard') for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4; ball(crown, '#e7a459', .09, Math.sin(a) * .53, .12 + random() * .25, Math.cos(a) * .53);
    }
  }
  g.rotation.y = random() * Math.PI * 2;
  return g;
}
export function createRock(seed = 1) {
  const g = new THREE.Group(), random = rng(seed); g.name = 'rock';
  const main = ball(g, ['#9ca7a0', '#899a95', '#b0b5a6'][Math.floor(random() * 3)], .55, 0, .28, 0);
  main.scale.multiply(new THREE.Vector3(.7 + random() * .5, .6 + random() * .4, .8 + random() * .4)); main.rotation.set(random(), random(), random());
  ball(g, '#8c9d91', .25, .35, .13, .2);
  return g;
}
export function createAnimal(kind = 'chicken') {
  const g = new THREE.Group(); g.name = `animal:${kind}`;
  if (kind === 'turtle') {
    const shell = ball(g, '#5e8864', .27, 0, .14, 0, 1); shell.scale.multiply(new THREE.Vector3(1, .62, 1.3));
    ball(g, '#a4b579', .1, 0, .12, .35);
    for (const x of [-.2, .2]) for (const z of [-.18, .18]) { const leg = ball(g, '#a4b579', .075, x, .06, z); leg.scale.z *= 1.4; }
    for (const x of [-.05, .05]) ball(g, '#303e32', .012, x, .15, .43);
  } else if (kind === 'cat') {
    const body = ball(g, '#d5a16c', .18, 0, .23, 0, 1); body.scale.multiply(new THREE.Vector3(.8, 1, 1.5));
    ball(g, '#e2b882', .14, 0, .4, .2, 1);
    for (const x of [-.085, .085]) {
      cyl(g, '#d5a16c', .07, .14, x, .53, .19, 0, 3);
      ball(g, '#35483f', .018, x * .65, .42, .322);
      for (const z of [-.16, .16]) box(g, '#d5a16c', .06, .18, .06, x, .1, z);
    }
    beam(g, '#b77e50', [0, .24, -.23], [.09, .55, -.4], .055);
    ball(g, '#ac6c60', .022, 0, .37, .34);
  } else {
    const body = ball(g, '#f1e6c5', .18, 0, .25, 0, 1); body.scale.multiply(new THREE.Vector3(1, 1, 1.3));
    ball(g, '#faf1d5', .11, 0, .43, .14);
    const beak = cyl(g, '#e2a04b', .048, .1, 0, .42, .26, 0, 4); beak.rotation.x = Math.PI / 2;
    ball(g, '#c86655', .055, 0, .55, .13);
    for (const x of [-.06, .06]) {
      beam(g, '#c59351', [x, .04, .02], [x, .19, .02], .027);
      ball(g, '#36372d', .014, x, .46, .22);
    }
    const wing = ball(g, '#ddcda8', .12, -.15, .27, -.02); wing.scale.multiply(new THREE.Vector3(.4, .75, 1));
    const tail = box(g, '#e4d8b5', .14, .22, .05, 0, .36, -.2); tail.rotation.x = -.5;
  }
  return g;
}

export function createRuin(type = 'arch') {
  const g = new THREE.Group(); g.name = `ruin:${type}`;
  if (type === 'cave') {
    const dark = box(g, '#283e3c', 1.6, 1.25, .12, 0, .63, -.22);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI;
      const rock = ball(g, i % 2 ? '#7f9188' : '#97a495', .5, Math.cos(a) * 1, Math.sin(a) * 1.2 + .15, 0, 0);
      rock.scale.multiply(new THREE.Vector3(1, .95, .8)); rock.rotation.z = a;
    }
    for (let i = 0; i < 3; i++) {
      const gem = cyl(g, '#86c4be', .12, .5, -.6 + i * .18, .25, .45, 0, 5); gem.rotation.z = (i - 1) * .35;
    }
    dark.receiveShadow = false;
  } else if (type === 'tree' || type === 'ancientTree') {
    cyl(g, '#806b51', .42, 2.2, 0, 1.1, 0, .22, 7);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      beam(g, '#806b51', [0, .3, 0], [Math.sin(a) * .9, .05, Math.cos(a) * .9], .18);
      beam(g, '#806b51', [0, 1.4, 0], [Math.sin(a) * 1.1, 2.3, Math.cos(a) * 1.1], .13);
      ball(g, ['#638a72', '#7aa481', '#4e7868'][i % 3], .75, Math.sin(a) * .9, 2.4, Math.cos(a) * .9, 1);
      ball(g, '#d8df99', .075, Math.sin(a) * 1.1, 1.65 + (i % 2) * .3, Math.cos(a) * 1.1);
    }
    ball(g, '#789b77', .85, 0, 2.85, 0, 1);
  } else if (type === 'shipwreck' || type === 'wreck') {
    const hull = box(g, '#876447', 1.1, .45, 2.4, 0, .3, 0); hull.rotation.z = -.16;
    for (const x of [-.6, .6]) {
      box(g, C.plank, .1, .55, 2.4, x, .65, 0);
      for (let i = 0; i < 4; i++) box(g, C.wood, .13, .8, .1, x, .6, (i - 1.5) * .6);
    }
    for (let i = 0; i < 6; i++) box(g, '#b08a5e', 1.15, .06, .3, 0, .55, (i - 2.5) * .35);
    beam(g, C.dark, [0, .5, -.4], [.2, 2.1, -.65], .1);
    box(g, '#d5c9a2', .5, .6, .035, .35, 1.6, -.64).rotation.z = -.15;
    crate(g, -.2, .6, .78);
    g.rotation.y = -.5;
  } else {
    for (const x of [-.65, .65]) {
      cyl(g, '#899d92', .29, 1.45, x, .72, 0, .24, 6);
      box(g, '#b9c0a8', .61, .18, .61, x, .1, 0);
      box(g, '#b9c0a8', .57, .17, .57, x, 1.42, 0);
      box(g, '#5e9b92', .08, .55, .03, x, .9, .26);
    }
    box(g, '#acb6a0', 1.95, .34, .6, 0, 1.67, 0).rotation.z = .035;
    cyl(g, '#79afa1', .18, .09, 0, 1.67, .34, .18, 6).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) ball(g, '#66865b', .18, -.83 + i * .19, 1.87, .1);
    const slab = box(g, '#a3ae9a', .55, .17, .5, .9, .09, .65); slab.rotation.y = .5;
  }
  return g;
}
