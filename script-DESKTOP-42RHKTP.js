/* script.js - black holographic site
   - navigation (button -> smooth scroll)
   - GSAP reveals + ScrollTrigger
   - card floating, tilt, hover glow
   - gallery/profile/video client-side uploads (preview only)
   - Three.js holographic particles + gold/ neon wave plane
   - contact form mailto fallback + success UI
*/

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

/* set year */
$('#year')?.textContent = new Date().getFullYear();

/* GSAP init */
gsap.registerPlugin(ScrollTrigger);

/* Smooth button nav (like Virtuous site) */
const navBtns = $$('.nav-btn');
navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.target;
    const el = document.getElementById(target);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 84;
    gsap.to(window, { scrollTo: top, duration: 0.85, ease: 'power2.out' });
  });
});

/* highlight active nav on scroll (throttled) */
const blocks = $$('.block');
function updateActiveNav(){
  const y = window.scrollY + 120;
  blocks.forEach(b => {
    const top = b.offsetTop;
    const bot = top + b.offsetHeight;
    const btn = document.querySelector(`.nav-btn[data-target="${b.id}"]`);
    if (!btn) return;
    if (y >= top && y < bot) btn.classList.add('active'); else btn.classList.remove('active');
  });
}
window.addEventListener('scroll', throttle(updateActiveNav, 120));
updateActiveNav();
function throttle(fn, t){ let last=0; return function(){ const now = Date.now(); if (now - last > t){ fn(); last = now; }}}

/* hero entrance */
gsap.from('.title', { y: 36, opacity: 0, duration: 1.0, ease: 'power3.out' });
gsap.from('.subtitle', { y: 18, opacity: 0, duration: 1.0, delay: 0.14 });
gsap.from('.hero-actions', { y: 12, opacity: 0, duration: 0.9, delay: 0.28 });

/* scroll reveals for blocks */
gsap.utils.toArray('.block').forEach((block, i) => {
  gsap.from(block.querySelectorAll('.block-title, .block-sub, p, .card, .case, .deep, .testimonial, .gallery-slot'), {
    scrollTrigger: { trigger: block, start: 'top 80%', toggleActions: 'play none none reverse' },
    y: 36, opacity: 0, duration: 0.9, delay: 0.04 * i, ease: 'power3.out', stagger: 0.06
  });
});

/* --- Card interactions: float, tilt, hover glow --- */
const cards = $$('.card');
cards.forEach(card => {
  // subtle float
  gsap.to(card, { y: '+=8', duration: 3 + Math.random()*2, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  // pointer tilt & parallax
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const rx = (py - 0.5) * 14; // rotateX
    const ry = (px - 0.5) * -18; // rotateY
    const s = 1.02;
    card.style.transform = `translateY(-8px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
    card.style.boxShadow = '0 28px 120px rgba(0,0,0,0.7)';
    // dynamic glow via CSS variables if needed
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
    card.style.boxShadow = '';
  });

  // tap to expand for mobile
  card.addEventListener('click', () => {
    card.classList.toggle('expanded');
    if (card.classList.contains('expanded')) gsap.to(card, { scale:1.03, duration:0.22 }); else gsap.to(card, { scale:1.0, duration:0.22 });
  });
});

/* --- Contact form (mailto fallback) --- */
const form = $('#contact-form');
const successEl = $('#contact-success');
const mailtoA = $('#mailto-fallback');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const book = form.book.value.trim();
    if (!name || !email || !book) { gsap.fromTo(form, { y: -6 }, { y: 0, duration: 0.18 }); alert('Please complete name, email and book title.'); return; }
    const subject = encodeURIComponent(`Placement Request: ${book} by ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nBook: ${book}\nGenre: ${form.genre.value}\n\nMessage:\n${form.message.value}`);
    const mailto = `mailto:hello@mildrednewbury.com?subject=${subject}&body=${body}`;
    window.open(mailto);
    form.style.display = 'none';
    successEl.hidden = false;
    gsap.from(successEl, { opacity: 0, y: 12, duration: 0.6 });
    mailtoA.href = mailto;
  });
}

/* --- Upload previews: profile, video, gallery (client-only preview) --- */
const profileUpload = $('#profile-upload');
const profileImg = $('#profile-img');
profileUpload?.addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = ev => profileImg.src = ev.target.result;
  reader.readAsDataURL(f);
});

const videoUpload = $('#video-upload');
const bgVideo = $('#bg-video');
videoUpload?.addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  bgVideo.src = url;
  bgVideo.play();
});

const galleryUpload = $('#gallery-upload');
const galleryGrid = $('#gallery-grid');
galleryUpload?.addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []).slice(0,6);
  files.forEach((file, i) => {
    const slot = galleryGrid.querySelector(`.gallery-slot[data-index="${i}"]`);
    if (!slot) return;
    const img = slot.querySelector('img');
    const reader = new FileReader();
    reader.onload = ev => img.src = ev.target.result;
    reader.readAsDataURL(file);
  });
});

/* --- Audio toggle (tiny ambient oscillator) --- */
const audioToggle = $('#toggle-audio');
let audioCtx = null, audioGain = null, osc = null, audioOn = false;
audioToggle?.addEventListener('click', () => {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      osc = audioCtx.createOscillator();
      audioGain = audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.value = 110;
      audioGain.gain.value = 0.0008;
      osc.connect(audioGain); audioGain.connect(audioCtx.destination); osc.start(0);
    }
    if (!audioOn) { audioGain.gain.setTargetAtTime(0.0008, audioCtx.currentTime, 0.02); audioOn = true; audioToggle.textContent = '🔊'; }
    else { audioGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); audioOn = false; audioToggle.textContent = '🔈'; }
  } catch (err) {
    alert('Audio not supported here');
  }
});

/* =================================================
   Three.js: holographic particles + gold/neon wave
   Tunable params at top of initThree (nodeCount, starCount)
   Canvas is pointer-events: none so interactions still work
   ================================================= */
(function initThree(){
  const canvas = document.getElementById('three-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth/window.innerHeight, 0.1, 2000);
  camera.position.set(0,0,140);

  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const netGroup = new THREE.Group(); scene.add(netGroup);

  // PERFORMANCE / STYLE PARAMS: change these to reduce GPU
  const params = {
    nodeCount: Math.min(700, Math.floor(window.innerWidth * 0.55)), // fewer => cheaper
    radius: 70,
    connectionDistance: 14,
    maxLineSegmentsPerNode: 5,
    attractStrength: 0.05,
    starCount: Math.min(450, Math.floor(window.innerWidth * 0.4))
  };

  // generate nodes
  const nodes = [];
  for (let i = 0; i < params.nodeCount; i++) {
    const phi = Math.acos(2*Math.random()-1);
    const theta = Math.random()*Math.PI*2;
    const r = params.radius * (0.7 + Math.random()*0.5);
    nodes.push({ x: Math.sin(phi)*Math.cos(theta)*r, y: Math.sin(phi)*Math.sin(theta)*r, z: Math.cos(phi)*r*(0.9+Math.random()*0.4), vx:0,vy:0,vz:0 });
  }

  // points geometry (gold-leaning)
  const posArray = new Float32Array(params.nodeCount*3);
  const colArray = new Float32Array(params.nodeCount*3);
  for (let i=0;i<params.nodeCount;i++){
    posArray[i*3]=nodes[i].x; posArray[i*3+1]=nodes[i].y; posArray[i*3+2]=nodes[i].z;
    colArray[i*3]=0.6 + 0.4*Math.random();
    colArray[i*3+1]=0.45 + 0.45*Math.random();
    colArray[i*3+2]=0.34 + 0.5*Math.random();
  }
  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(posArray,3));
  pointsGeo.setAttribute('color', new THREE.BufferAttribute(colArray,3));
  const pointsMat = new THREE.PointsMaterial({ size:1.4, vertexColors:true, transparent:true, opacity:0.95, depthTest:false, blending:THREE.AdditiveBlending });
  const points = new THREE.Points(pointsGeo, pointsMat); netGroup.add(points);

  // dynamic lines
  const maxSegments = params.nodeCount * params.maxLineSegmentsPerNode;
  const linePos = new Float32Array(maxSegments * 6);
  const lineCol = new Float32Array(maxSegments * 6);
  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.BufferAttribute(linePos,3));
  lineGeom.setAttribute('color', new THREE.BufferAttribute(lineCol,3));
  lineGeom.setDrawRange(0,0);
  const lineMat = new THREE.LineBasicMaterial({ vertexColors:true, transparent:true, opacity:0.95, blending:THREE.AdditiveBlending, depthTest:false });
  const lines = new THREE.LineSegments(lineGeom, lineMat); netGroup.add(lines);

  // holographic wave plane (fragment + vertex shader)
  const planeGeo = new THREE.PlaneGeometry(500, 320, 120, 90);
  const planeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.12 } },
    vertexShader: `
      varying vec2 vUv; varying float vWave; uniform float uTime;
      void main(){ vUv = uv; vec3 p = position; float w1 = sin((uv.x + uTime*0.12)*5.0)*1.8; float w2 = cos((uv.y + uTime*0.07)*3.0)*1.2; p.z += (w1 + w2) * 6.0 * (1.0 - uv.y); vWave = w1 + w2; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv; varying float vWave; uniform float uOpacity;
      void main(){
        vec3 a = vec3(1.0,0.9,0.6);
        vec3 b = vec3(0.78,0.27,1.0);
        vec3 c = vec3(0.0,0.86,0.67);
        float g = smoothstep(0.0, 1.0, vUv.y + vWave*0.04);
        vec3 color = mix(mix(a,b,g), c, 0.28);
        float alpha = uOpacity + 0.05 * sin(vWave*1.3 + vUv.x*6.0);
        float rim = pow(1.0 - abs(vUv.x - 0.5)*2.0, 6.0) * 0.06;
        color += vec3(1.0,0.88,0.55) * rim * 0.6;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true, depthWrite: false
  });
  const plane = new THREE.Mesh(planeGeo, planeMat); plane.rotation.x = -0.28; plane.position.set(0, -6, -30); scene.add(plane);

  // starfield
  const starGeo = new THREE.BufferGeometry(); const starCount = params.starCount;
  const starPos = new Float32Array(starCount*3);
  for (let i=0;i<starCount;i++){ starPos[i*3] = (Math.random()-0.5)*800; starPos[i*3+1] = (Math.random()-0.5)*400; starPos[i*3+2] = -150 - Math.random()*700; }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos,3));
  const starMat = new THREE.PointsMaterial({ size:0.8, color:0xffffff, opacity:0.12, transparent:true });
  const stars = new THREE.Points(starGeo, starMat); scene.add(stars);

  // mouse interaction
  const mouse = new THREE.Vector2(-9999,-9999), ray = new THREE.Raycaster(), planeRef = new THREE.Plane(new THREE.Vector3(0,0,1), 0), hoverPoint = new THREE.Vector3();
  window.addEventListener('mousemove', e => { mouse.x = (e.clientX/window.innerWidth)*2 - 1; mouse.y = -(e.clientY/window.innerHeight)*2 + 1; });
  window.addEventListener('touchmove', e => { if (e.touches && e.touches[0]) { const t=e.touches[0]; mouse.x=(t.clientX/window.innerWidth)*2-1; mouse.y=-(t.clientY/window.innerHeight)*2+1; } }, { passive:true });

  function updateNetwork(t){
    // nodes movement and pointer attraction
    for (let i=0;i<nodes.length;i++){
      const n = nodes[i];
      const s = 0.0012 * (i % 9 + 1);
      n.vx += Math.cos(t*s) * 0.004; n.vy += Math.sin(t*s*0.7) * 0.004;
      ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(planeRef, hoverPoint);
      const dx = hoverPoint.x - n.x, dy = hoverPoint.y - n.y, dz = hoverPoint.z - n.z;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz) + 0.0001;
      if (dist < 60) { const push = (1 - dist/60) * params.attractStrength; n.vx += dx*push; n.vy += dy*push; n.vz += dz*push*0.6; }
      n.vx += (Math.random()-0.5)*0.002; n.vy += (Math.random()-0.5)*0.002; n.vz += (Math.random()-0.5)*0.002;
      n.vx *= 0.986; n.vy *= 0.986; n.vz *= 0.986;
      n.x += n.vx; n.y += n.vy; n.z += n.vz;
      posArray[i*3] = n.x; posArray[i*3+1] = n.y; posArray[i*3+2] = n.z;
    }

    // build line segments (budgeted)
    const maxSegs = Math.floor(linePos.length/6); let segIndex = 0;
    for (let i=0;i<nodes.length;i++){
      const ni = nodes[i]; let con = 0;
      for (let j=i+1;j<nodes.length;j++){
        const nj = nodes[j];
        const dx = ni.x - nj.x, dy = ni.y - nj.y, dz = ni.z - nj.z;
        const d2 = dx*dx + dy*dy + dz*dz;
        if (d2 < params.connectionDistance * params.connectionDistance){
          if (segIndex >= maxSegs) break;
          linePos[segIndex*6+0] = ni.x; linePos[segIndex*6+1] = ni.y; linePos[segIndex*6+2] = ni.z;
          linePos[segIndex*6+3] = nj.x; linePos[segIndex*6+4] = nj.y; linePos[segIndex*6+5] = nj.z;
          const inv = 1.0 - Math.min(1.0, d2 / (params.connectionDistance * params.connectionDistance));
          lineCol[segIndex*6+0] = 0.6 + 0.4 * inv; lineCol[segIndex*6+1] = 0.45 + 0.45*inv; lineCol[segIndex*6+2] = 0.34 + 0.5*inv;
          lineCol[segIndex*6+3] = lineCol[segIndex*6+0]; lineCol[segIndex*6+4] = lineCol[segIndex*6+1]; lineCol[segIndex*6+5] = lineCol[segIndex*6+2];
          segIndex++; con++; if (con >= params.maxLineSegmentsPerNode) break;
        }
      }
      if (segIndex >= maxSegs) break;
    }

    lineGeom.attributes.position.array.set(linePos);
    lineGeom.attributes.color.array.set(lineCol);
    lineGeom.setDrawRange(0, segIndex*2);
    lineGeom.attributes.position.needsUpdate = true;
    lineGeom.attributes.color.needsUpdate = true;
    pointsGeo.attributes.position.needsUpdate = true;
  }

  const clock = new THREE.Clock();
  function animate(){
    const t = clock.getElapsedTime();
    planeMat.uniforms.uTime.value = t;
    camera.position.x = Math.sin(t*0.03)*6; camera.position.y = Math.sin(t*0.018)*2; camera.lookAt(0,0,0);
    updateNetwork(t);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
})(); // end three init
// --- end of script.js ---