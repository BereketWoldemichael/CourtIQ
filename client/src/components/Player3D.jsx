import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Stylized 3D player model built from real data: true height (to scale),
// team colors, jersey number and the player's ESPN headshot as the face.
// Pass one player, or two to see them side by side at real relative height.

export function heightInches(display) {
  const m = /(\d+)'\s*(\d+)?/.exec(display || '');
  return m ? Number(m[1]) * 12 + Number(m[2] || 0) : 78; // default 6'6"
}

const SKIN = '#b9bec8'; // neutral mannequin tone for arms and legs
const INCH = 0.0254; // meters per inch

function jerseyTexture(number, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256); // transparent, so only the number shows on the jersey
  g.fillStyle = fg;
  g.font = 'bold 120px "Barlow Condensed", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 8;
  g.strokeStyle = bg === '#ffffff' ? '#222' : 'rgba(0,0,0,.25)';
  g.strokeText(number, 128, 140);
  g.fillText(number, 128, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function contrast(hex) {
  const n = parseInt((hex || '#333333').slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111111' : '#ffffff';
}

function makeFace(url, mesh) {
  // Crop ESPN's 600x436 headshot down to the face and put it on a round decal.
  // The decal stays hidden unless the photo loads.
  const mat = mesh.material;
  mesh.visible = false;
  if (url) {
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.repeat.set(0.34, 0.47);
        tex.offset.set(0.335, 0.395);
        mat.map = tex;
        mat.color.set('#ffffff');
        mat.needsUpdate = true;
        mesh.visible = true;
      },
      undefined,
      () => {} // no photo: keep the plain head
    );
  }
}

function buildPlayer(p) {
  const color = p.color || '#33415c';
  const accent = p.altColor && p.altColor !== color ? p.altColor : contrast(color);
  const inches = heightInches(p.height);
  const H = inches * INCH; // height in meters
  const s = H / 1.98; // body proportions designed for a 6'6" player
  const group = new THREE.Group();

  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...extra });
  const skin = mat(SKIN, { roughness: 0.85 });
  const jerseyMat = mat(color);
  const add = (geo, m, x, y, z, rx = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, 0, rz);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Shoes and legs
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(0.13, 0.08, 0.3), mat('#f4f4f4'), side * 0.12, 0.04, 0.04);
    add(new THREE.CapsuleGeometry(0.065, 0.62, 6, 12), skin, side * 0.12, 0.45, 0);
    // shorts
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.36, 16), mat(color), side * 0.115, 0.86, 0);
  }
  // Waistband
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 24), mat(accent), 0, 1.03, 0);

  // Jersey: tapered torso with the number on front and back
  const torso = new THREE.CylinderGeometry(0.27, 0.24, 0.62, 24, 1, true);
  add(torso, jerseyMat, 0, 1.34, 0);
  add(new THREE.CircleGeometry(0.27, 24), jerseyMat, 0, 1.65, 0, -Math.PI / 2);
  const num = (p.jersey || '').replace('#', '') || '0';
  const numTex = jerseyTexture(num, color, accent);
  const plate = new THREE.PlaneGeometry(0.3, 0.3);
  add(plate, mat('#ffffff', { map: numTex, transparent: true, depthWrite: false }), 0, 1.36, 0.258);
  const back = add(plate, mat('#ffffff', { map: numTex, transparent: true, depthWrite: false }), 0, 1.36, -0.258);
  back.rotation.y = Math.PI;
  // Trim at the arm holes
  for (const side of [-1, 1]) add(new THREE.TorusGeometry(0.075, 0.015, 8, 16), mat(accent), side * 0.27, 1.56, 0, 0, Math.PI / 2);

  // Arms, slightly out from the body
  for (const side of [-1, 1]) {
    add(new THREE.SphereGeometry(0.075, 16, 12), skin, side * 0.31, 1.58, 0);
    add(new THREE.CapsuleGeometry(0.055, 0.58, 6, 12), skin, side * 0.37, 1.22, 0, 0, side * 0.12);
    add(new THREE.SphereGeometry(0.06, 12, 10), skin, side * 0.42, 0.88, 0);
  }

  // Neck and head; the face is the player's real photo
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 16), skin, 0, 1.7, 0);
  add(new THREE.SphereGeometry(0.15, 32, 24), skin, 0, 1.87, -0.01);
  const face = add(new THREE.CircleGeometry(0.14, 40), mat(SKIN, { roughness: 0.8 }), 0, 1.87, 0.152);
  face.castShadow = false;
  makeFace(p.headshot, face);

  group.scale.setScalar(s); // scale the whole body to the player's real height
  group.userData = { height: H };
  return group;
}

export default function Player3D({ players }) {
  const mount = useRef(null);
  const [failed, setFailed] = useState(false);
  const key = players.map((p) => `${p.id}:${p.height}:${p.color}`).join('|');

  useEffect(() => {
    const el = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight('#ffffff', '#8a7a66', 1.6));
    const sun = new THREE.DirectionalLight('#ffffff', 2.2);
    sun.position.set(2, 5, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    // Hardwood floor with a center-circle line
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.MeshStandardMaterial({ color: '#d9a066', roughness: 0.7 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.24, 64), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    const gap = 1.05;
    const figures = players.map((p, i) => {
      const f = buildPlayer(p);
      f.position.x = players.length === 2 ? (i === 0 ? -gap / 2 : gap / 2) : 0;
      scene.add(f);
      return f;
    });
    const tallest = Math.max(...figures.map((f) => f.userData.height));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, tallest * 0.52, 0);
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 9;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotate = !reduce && players.length === 1;
    controls.autoRotateSpeed = 1.6;
    // Back the camera up just enough to fit the tallest player (plus margin) in view
    const fit = (tallest * 1.25) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, tallest * 0.62, Math.max(fit, players.length === 2 ? 4 : 3));

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let frame;
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); });
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (failed) return <div className="p3d fallback muted">3D view needs WebGL, which this browser doesn't support.</div>;
  return (
    <div className="p3d-wrap">
      <div ref={mount} className="p3d" />
      <div className="p3d-labels">
        {players.map((p) => (
          <span key={p.id}><b>{p.name}</b> {p.height || ''}</span>
        ))}
      </div>
      <div className="muted small p3d-hint">Drag to spin · scroll to zoom · drawn to real height</div>
    </div>
  );
}
