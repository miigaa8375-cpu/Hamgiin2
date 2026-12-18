import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Тайзны гэрэлтүүлэг, медаль цом, одон тоосонцрыг кодоор үүсгэнэ.
export function startScene(canvas) {
  const small = matchMedia('(max-width: 700px)').matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small || weak ? 1.25 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080914, 0.045);
  const camera = new THREE.PerspectiveCamera(37, 1, .1, 70);
  camera.position.set(0, .15, 10.4);

  const envScene = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, .04).texture;
  envScene.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xd6dcff, 0x21152f, 1.8));
  const key = new THREE.PointLight(0xffd796, 115, 25, 1.7);
  key.position.set(1.4, 3.2, 4.5);
  scene.add(key);
  const rim = new THREE.PointLight(0x54d9f7, 44, 18, 2);
  rim.position.set(-4, 1, -2);
  scene.add(rim);
  const magentaRim = new THREE.PointLight(0xd94ca7, 25, 16, 2);
  magentaRim.position.set(4, -1, -2);
  scene.add(magentaRim);

  const stage = new THREE.Group();
  scene.add(stage);
  const trophy = new THREE.Group();
  stage.add(trophy);
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xf1bf67, metalness: 1, roughness: .15, clearcoat: 1,
    clearcoatRoughness: .08, envMapIntensity: 1.8,
  });
  const profile = [new THREE.Vector2(.12, -.92), new THREE.Vector2(.3, -.81), new THREE.Vector2(.19, -.58), new THREE.Vector2(.18, -.12), new THREE.Vector2(.3, .05), new THREE.Vector2(.63, .15), new THREE.Vector2(.84, .49), new THREE.Vector2(.88, .64), new THREE.Vector2(.79, .67)];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), gold);
  trophy.add(bowl);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.38, .53, .18, 48), gold);
  foot.position.y = -.9;
  trophy.add(foot);
  const handles = new THREE.TorusGeometry(.3, .055, 14, 48, Math.PI * 1.15);
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(handles, gold);
    handle.position.set(side * .68, .42, 0);
    handle.rotation.z = side * Math.PI * .03;
    trophy.add(handle);
  }
  const inset = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 1), new THREE.MeshPhysicalMaterial({ color: 0xfff1c4, metalness: .72, roughness: .12, emissive: 0xe69b37, emissiveIntensity: .45, clearcoat: 1 }));
  inset.position.set(0, .28, .57);
  trophy.add(inset);
  trophy.position.set(1.8, .05, 0);
  trophy.scale.setScalar(1.15);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xd6ad69, transparent: true, opacity: .66 });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.16 + i * .21, .006, 8, 160), ringMaterial);
    ring.rotation.x = Math.PI * (.35 + i * .1);
    ring.rotation.y = i * .7;
    ring.position.copy(trophy.position);
    ring.userData.speed = (i % 2 ? -1 : 1) * (.12 + i * .035);
    stage.add(ring);
  }

  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 5.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .055, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  cone.position.set(1.8, 2.85, -1.1);
  cone.rotation.z = Math.PI;
  stage.add(cone);

  const count = small || weak ? 720 : 2400;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const radius = 1.25 + Math.random() * 4.7;
    const angle = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (Math.random() - .5) * 7.2;
    positions[i * 3 + 2] = (Math.random() - .5) * 5.2;
    sizes[i] = .55 + Math.random() * 1.5;
    phases[i] = Math.random() * 6.28;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  dustGeometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const dustMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPixelRatio; varying float vGlow; void main(){ vec3 p=position; p.y += sin(uTime*.24+aPhase)*.12; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uPixelRatio*(38.0/-mv.z); vGlow=.4+.6*abs(sin(uTime*.8+aPhase)); }`,
    fragmentShader: `varying float vGlow; void main(){ float d=length(gl_PointCoord-.5); float core=smoothstep(.5,.03,d); float halo=smoothstep(.5,.18,d)*.34; gl_FragColor=vec4(vec3(1.0,.76,.43), (core+halo)*vGlow); }`,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  stage.add(dust);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), small || weak ? .24 : .42, .72, .76);
  composer.addPass(bloom);

  let targetX = 0, targetY = .15, pointerX = 0, pointerY = 0;
  const onPointer = e => { pointerX = (e.clientX / innerWidth - .5) * .5; pointerY = (e.clientY / innerHeight - .5) * .28; };
  addEventListener('pointermove', onPointer, { passive: true });
  const sections = [
    { trigger: '.hero', x: 0, y: .15, z: 10.4, sx: 0 },
    { trigger: '#vote', x: .7, y: -.12, z: 11.7, sx: -.5 },
    { trigger: '#results-section', x: -.5, y: -.28, z: 10.8, sx: .55 },
    { trigger: '#hall', x: .1, y: .18, z: 9.7, sx: -.15 },
  ];
  if (!reduced) sections.forEach(point => ScrollTrigger.create({
    trigger: point.trigger, start: 'top 72%', end: 'bottom 28%',
    onEnter: () => { targetX = point.x; targetY = point.y; gsap.to(camera.position, { z: point.z, duration: 1.2, ease: 'power3.out' }); gsap.to(stage.position, { x: point.sx, duration: 1.15, ease: 'power3.out' }); },
    onEnterBack: () => { targetX = point.x; targetY = point.y; gsap.to(camera.position, { z: point.z, duration: 1.2, ease: 'power3.out' }); gsap.to(stage.position, { x: point.sx, duration: 1.15, ease: 'power3.out' }); },
  }));

  let active = true;
  const visibility = new IntersectionObserver(entries => { active = entries.some(entry => entry.isIntersecting); });
  visibility.observe(document.body);
  let frame = 0;
  const clock = new THREE.Clock();
  function render() {
    frame = requestAnimationFrame(render);
    if (!active || document.hidden) return;
    const time = clock.getElapsedTime();
    dustMaterial.uniforms.uTime.value = reduced ? 0 : time;
    if (!reduced) {
      camera.position.x += (targetX + pointerX * .2 - camera.position.x) * .026;
      camera.position.y += (targetY - pointerY * .2 - camera.position.y) * .026;
      camera.lookAt(0, 0, 0);
      trophy.rotation.y += ((pointerX * .09 + Math.sin(time * .32) * .12) - trophy.rotation.y) * .025;
      trophy.rotation.x += ((-pointerY * .07) - trophy.rotation.x) * .025;
      stage.children.filter(child => child.userData.speed).forEach(ring => { ring.rotation.z += ring.userData.speed * .002; ring.rotation.y += ring.userData.speed * .001; });
    }
    composer.render();
  }
  render();
  const resize = () => { const width = innerWidth, height = innerHeight; renderer.setSize(width, height, false); composer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize, { passive: true });
  resize();
  return () => { cancelAnimationFrame(frame); removeEventListener('resize', resize); removeEventListener('pointermove', onPointer); visibility.disconnect(); composer.dispose(); renderer.dispose(); dustGeometry.dispose(); dustMaterial.dispose(); gold.dispose(); scene.environment?.dispose?.(); };
}
