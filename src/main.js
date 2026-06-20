import './style.css'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const chapters = [
  { id: 'origin', code: '01', kicker: 'RENEWABLE ORIGIN', title: '从风与光，\n提取第一克氢。', description: '可再生能源进入柔性制氢系统，把波动电力转化为可储存、可运输的绿色分子。', asset: 'wind', position: 0, metrics: [['能源来源', '风光互补'], ['系统响应', '< 200ms'], ['概念规模', '20 MW']] },
  { id: 'production', code: '02', kicker: 'GREEN HYDROGEN', title: '让电流穿过水，\n留下零碳燃料。', description: '模块化电解槽跟随绿电曲线运行，数字控制层持续校准效率、温度与产氢节奏。', asset: 'electrolyzer', position: 28, metrics: [['电解效率', '75% DEMO'], ['运行压力', '3.2 MPa'], ['模块可用率', '99.2%']] },
  { id: 'logistics', code: '03', kicker: 'STORAGE NETWORK', title: '把不可见的能量，\n送往每一条产线。', description: '储氢、压缩与调度被纳入同一张网络，根据工业负荷提前分配容量与运输窗口。', asset: 'storage', position: 56, metrics: [['调度节点', '24'], ['缓冲时长', '36 H'], ['状态追踪', 'REAL-TIME']] },
  { id: 'application', code: '04', kicker: 'ZERO-CARBON USE', title: '氢抵达终点，\n碳排在这里退场。', description: '燃料电池与工业用氢协同供能，让化工、交通和园区微网共享同一条低碳基础设施。', asset: 'city', position: 84, metrics: [['应用场景', '3 CLUSTERS'], ['示范终端', '128'], ['概念减排', '42 kt/y']] },
]

const assets = {
  wind: '/assets/wind-array.glb',
  electrolyzer: '/assets/electrolyzer.glb',
  storage: '/assets/storage-loop.glb',
  city: '/assets/fuel-cell-city.glb',
}

document.querySelector('#app').innerHTML = `
<main class="experience">
  <div id="world" aria-label="循光能源氢能产业链三维沙盘"></div>
  <div class="veil"></div>
  <header>
    <a class="brand" href="#" aria-label="循光能源首页"><i></i><span>循光能源<small>XUNGUANG ENERGY</small></span></a>
    <div class="system"><i></i><span id="systemState">DIGITAL TWIN CONNECTING</span></div>
    <button id="autoTour" class="text-button" aria-pressed="false">AUTO TOUR</button>
  </header>
  <section class="story" aria-live="polite">
    <div class="eyebrow"><span id="chapterCode">01 / 04</span><em id="chapterKicker">RENEWABLE ORIGIN</em></div>
    <h1 id="chapterTitle">从风与光，<br>提取第一克氢。</h1>
    <p id="chapterDescription">可再生能源进入柔性制氢系统，把波动电力转化为可储存、可运输的绿色分子。</p>
    <button id="nextChapter" class="next-button"><span>进入下一工段</span><b>↗</b></button>
  </section>
  <aside class="data-panel">
    <div class="panel-head"><span>LIVE SECTOR DATA</span><b>概念样片</b></div>
    <dl id="metrics"></dl>
    <div class="resident"><span>RESIDENT ASSETS</span><b id="residentCount">0 / 3</b></div>
  </aside>
  <div class="hotspot-layer" id="hotspotLayer"></div>
  <nav class="chapter-nav" aria-label="产业链章节">
    ${chapters.map((chapter, index) => `<button data-chapter="${index}" ${index === 0 ? 'class="active" aria-current="step"' : ''}><i></i><span>${chapter.code}</span><b>${['能源起点', '绿氢制备', '储运网络', '终端应用'][index]}</b></button>`).join('')}
  </nav>
  <div class="loading" id="loader"><span>LOADING INDUSTRIAL ASSET</span><i><b id="loadBar"></b></i><em id="loadPercent">0%</em></div>
  <p class="demo-note">FICTIONAL BRAND · DEMO DATA · THREE.JS EXPERIENCE</p>
</main>`

const mount = document.querySelector('#world')
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x07100e)
scene.fog = new THREE.FogExp2(0x07100e, 0.022)
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 150)
camera.position.set(8, 6, 12)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.15 : 1.6))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.12
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
mount.append(renderer.domElement)

scene.add(new THREE.HemisphereLight(0xd8f7e9, 0x07100e, 1.8))
const sun = new THREE.DirectionalLight(0xeafff4, 3.4)
sun.position.set(-12, 18, 10)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
scene.add(sun)
const followLight = new THREE.PointLight(0x62f2b6, 32, 28, 2)
scene.add(followLight)

function disposeSource(root) {
  const materials = new Set()
  const textures = new Set()
  root.traverse((child) => {
    if (!child.isMesh) return
    child.geometry?.dispose()
    const list = Array.isArray(child.material) ? child.material : [child.material]
    list.forEach((material) => {
      if (!material || materials.has(material)) return
      materials.add(material)
      Object.values(material).forEach((value) => { if (value?.isTexture) textures.add(value) })
      material.dispose()
    })
  })
  textures.forEach((texture) => texture.dispose())
}

class AssetRegistry {
  constructor() {
    this.loader = new GLTFLoader()
    this.cache = new Map()
    this.requests = 0
    this.hits = 0
  }
  async acquire(key, progress = () => {}) {
    let entry = this.cache.get(key)
    if (!entry) {
      entry = { refs: 0, state: 'loading', source: null, promise: null }
      this.requests += 1
      entry.promise = this.loader.loadAsync(assets[key], (event) => progress(event.total ? event.loaded / event.total : 0.4)).then((gltf) => {
        const box = new THREE.Box3().setFromObject(gltf.scene)
        const center = box.getCenter(new THREE.Vector3())
        const size = box.getSize(new THREE.Vector3())
        const scale = 5 / Math.max(size.x, size.y, size.z)
        gltf.scene.scale.setScalar(scale)
        gltf.scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
        const source = new THREE.Group()
        source.add(gltf.scene)
        source.updateMatrixWorld(true)
        entry.source = source
        entry.state = 'ready'
        progress(1)
        return source
      }).catch((error) => { this.cache.delete(key); throw error })
      this.cache.set(key, entry)
    } else this.hits += 1
    const source = entry.state === 'ready' ? entry.source : await entry.promise
    entry.refs += 1
    const clone = source.clone(true)
    clone.traverse((child) => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true } })
    return clone
  }
  release(key) { const entry = this.cache.get(key); if (entry) entry.refs = Math.max(0, entry.refs - 1) }
  dispose() { for (const entry of this.cache.values()) if (entry.source) disposeSource(entry.source); this.cache.clear() }
}

const registry = new AssetRegistry()
const zoneRoot = new THREE.Group()
scene.add(zoneRoot)
const platformGeometry = new THREE.BoxGeometry(18, 0.28, 13)
const platformMaterial = new THREE.MeshStandardMaterial({ color: 0x101d19, roughness: 0.9, metalness: 0.12 })
const pipelineGeometry = new THREE.CylinderGeometry(0.075, 0.075, 19, 12)
const pipelineMaterial = new THREE.MeshStandardMaterial({ color: 0x64f5bd, emissive: 0x176949, emissiveIntensity: 1.35, roughness: 0.22, metalness: 0.62 })
const placeholderGeometry = new THREE.IcosahedronGeometry(1.05, 1)
const proxyGeometry = new THREE.CylinderGeometry(2.6, 2.6, 4.8, 16)
const clickable = []

class ZoneManager {
  constructor() { this.zones = new Map(); this.pending = 0; this.ready = new Set() }
  reconcile(index) {
    const desired = new Set([index - 1, index, index + 1].filter((value) => value >= 0 && value < chapters.length))
    for (const [zoneIndex, zone] of this.zones) if (!desired.has(zoneIndex)) this.unload(zoneIndex, zone)
    desired.forEach((zoneIndex) => { if (!this.zones.has(zoneIndex)) this.load(zoneIndex) })
  }
  load(index) {
    const chapter = chapters[index]
    const group = new THREE.Group()
    group.position.x = chapter.position
    group.scale.setScalar(0.001)
    const platform = new THREE.Mesh(platformGeometry, platformMaterial)
    platform.position.y = -0.16; platform.receiveShadow = true; group.add(platform)
    const pipe = new THREE.Mesh(pipelineGeometry, pipelineMaterial)
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 0.18, -3.85); group.add(pipe)
    const ringMaterial = new THREE.MeshBasicMaterial({ color: index === 2 ? 0xe4b675 : 0x64f5bd, transparent: true, opacity: 0.54 })
    const ringGeometry = new THREE.TorusGeometry(3.4, 0.025, 8, 72)
    const ring = new THREE.Mesh(ringGeometry, ringMaterial)
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; group.add(ring)
    const grid = new THREE.GridHelper(16, 16, 0x326d58, 0x18342b)
    grid.position.y = 0.02; grid.material.transparent = true; grid.material.opacity = 0.35; group.add(grid)
    const infrastructure = new THREE.Group()
    for (let i = 0; i < 8; i += 1) {
      const height = 0.4 + ((index * 7 + i * 3) % 9) * 0.14
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.38, height, 0.38), new THREE.MeshStandardMaterial({ color: 0x21342e, roughness: 0.78, metalness: 0.3 }))
      block.position.set(-7.2 + i * 2.05, height / 2, 4.2); infrastructure.add(block)
    }
    group.add(infrastructure)
    const placeholderMaterial = new THREE.MeshBasicMaterial({ color: 0x64f5bd, wireframe: true, transparent: true, opacity: 0.38 })
    const placeholder = new THREE.Mesh(placeholderGeometry, placeholderMaterial)
    placeholder.position.y = 1.8; group.add(placeholder)
    const proxyMaterial = new THREE.MeshBasicMaterial({ visible: false })
    const proxy = new THREE.Mesh(proxyGeometry, proxyMaterial)
    proxy.position.y = 2.25; proxy.userData.chapter = index; group.add(proxy); clickable.push(proxy)
    const zone = { group, index, token: Symbol(chapter.id), asset: null, age: 0, ring, placeholder, local: [ringGeometry, ringMaterial, grid.geometry, grid.material, proxyMaterial, ...infrastructure.children.flatMap((mesh) => [mesh.geometry, mesh.material])] }
    this.zones.set(index, zone); zoneRoot.add(group); this.pending += 1
    registry.acquire(chapter.asset, (value) => { if (index === activeIndex) setLoading(value) }).then((model) => {
      this.pending -= 1
      if (!this.zones.has(index) || this.zones.get(index).token !== zone.token) { registry.release(chapter.asset); return }
      group.remove(placeholder); placeholderMaterial.dispose()
      model.position.y = 0.05; model.rotation.y = -0.28 + index * 0.18; group.add(model); zone.asset = model; this.ready.add(index)
      if (index === activeIndex) finishLoading()
    }).catch(() => { this.pending -= 1; placeholderMaterial.color.setHex(0xff695f); if (index === activeIndex) finishLoading('DEGRADED') })
  }
  unload(index, zone) {
    zone.token = Symbol('expired'); zoneRoot.remove(zone.group)
    if (zone.asset) registry.release(chapters[index].asset)
    const proxyIndex = clickable.indexOf(zone.group.children.find((child) => child.userData.chapter === index))
    if (proxyIndex >= 0) clickable.splice(proxyIndex, 1)
    zone.local.forEach((resource) => resource.dispose())
    if (!zone.asset) zone.placeholder.material.dispose()
    this.zones.delete(index); this.ready.delete(index)
  }
  update() {
    this.zones.forEach((zone) => {
      zone.age = Math.min(1, zone.age + 0.035)
      const scale = THREE.MathUtils.smoothstep(zone.age, 0, 1)
      zone.group.scale.setScalar(scale)
      zone.ring.rotation.z += 0.0018
    })
  }
}

const manager = new ZoneManager()
const hotspots = chapters.map((chapter, index) => {
  const button = document.createElement('button')
  button.className = 'hotspot'; button.dataset.chapter = index
  button.innerHTML = `<i></i><span>${chapter.code}<b>${['能源起点', '绿氢制备', '储运网络', '终端应用'][index]}</b></span>`
  button.addEventListener('click', () => setChapter(index))
  document.querySelector('#hotspotLayer').append(button)
  return button
})

let activeIndex = 0
let autoTour = false
let autoDeadline = performance.now() + 6000
const cameraDesired = new THREE.Vector3()
const lookDesired = new THREE.Vector3()
const lookCurrent = new THREE.Vector3(0, 1.4, 0)
const pointer = new THREE.Vector2()
const raycaster = new THREE.Raycaster()
let hoveredProxy = null

function setLoading(value = 0) {
  document.querySelector('#loader').classList.remove('done')
  const percent = Math.round(value * 100)
  document.querySelector('#loadBar').style.transform = `scaleX(${value})`
  document.querySelector('#loadPercent').textContent = `${percent}%`
  document.querySelector('#systemState').textContent = 'STREAMING INDUSTRIAL ASSET'
}
function finishLoading(state = 'DIGITAL TWIN ONLINE') {
  document.querySelector('#loader').classList.add('done')
  document.querySelector('#systemState').textContent = state
}
function renderMetrics(chapter) {
  document.querySelector('#metrics').innerHTML = chapter.metrics.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')
}
function setChapter(index) {
  activeIndex = (index + chapters.length) % chapters.length
  const chapter = chapters[activeIndex]
  manager.reconcile(activeIndex)
  document.querySelector('#chapterCode').textContent = `${chapter.code} / 04`
  document.querySelector('#chapterKicker').textContent = chapter.kicker
  document.querySelector('#chapterTitle').innerHTML = chapter.title.replace('\n', '<br>')
  document.querySelector('#chapterDescription').textContent = chapter.description
  renderMetrics(chapter)
  document.querySelector('.story').classList.remove('change')
  requestAnimationFrame(() => document.querySelector('.story').classList.add('change'))
  document.querySelectorAll('[data-chapter]').forEach((button) => {
    const selected = Number(button.dataset.chapter) === activeIndex
    button.classList.toggle('active', selected)
    if (selected) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current')
  })
  autoDeadline = performance.now() + 6000
  if (manager.ready.has(activeIndex)) finishLoading(); else setLoading(0.08)
}

document.querySelectorAll('.chapter-nav [data-chapter]').forEach((button) => button.addEventListener('click', () => setChapter(Number(button.dataset.chapter))))
document.querySelector('#nextChapter').addEventListener('click', () => setChapter(activeIndex + 1))
document.querySelector('#autoTour').addEventListener('click', (event) => {
  autoTour = !autoTour; event.currentTarget.setAttribute('aria-pressed', String(autoTour)); event.currentTarget.classList.toggle('active', autoTour)
  event.currentTarget.textContent = autoTour ? 'PAUSE TOUR' : 'AUTO TOUR'; autoDeadline = performance.now() + 5200
})
addEventListener('keydown', (event) => { if (event.key === 'ArrowRight') setChapter(activeIndex + 1); if (event.key === 'ArrowLeft') setChapter(activeIndex - 1) })

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
}
renderer.domElement.addEventListener('pointermove', (event) => {
  updatePointer(event); raycaster.setFromCamera(pointer, camera)
  const hit = raycaster.intersectObjects(clickable, false)[0]?.object ?? null
  hoveredProxy = hit; renderer.domElement.style.cursor = hit ? 'pointer' : 'default'
})
renderer.domElement.addEventListener('click', (event) => { updatePointer(event); raycaster.setFromCamera(pointer, camera); const hit = raycaster.intersectObjects(clickable, false)[0]; if (hit) setChapter(hit.object.userData.chapter) })

function updateHotspots() {
  chapters.forEach((chapter, index) => {
    const zone = manager.zones.get(index)
    const button = hotspots[index]
    if (!zone) { button.hidden = true; return }
    const position = new THREE.Vector3(chapter.position, 4.6, 0).project(camera)
    const visible = position.z < 1 && Math.abs(position.x) < 1.15 && Math.abs(position.y) < 1.1
    button.hidden = !visible
    button.style.transform = `translate(${(position.x * 0.5 + 0.5) * mount.clientWidth}px, ${(-position.y * 0.5 + 0.5) * mount.clientHeight}px)`
    button.classList.toggle('active', index === activeIndex)
  })
}

function resize() {
  const width = mount.clientWidth, height = mount.clientHeight
  camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false)
}
new ResizeObserver(resize).observe(mount)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
const timer = new THREE.Timer(); timer.connect(document)
function animate(time) {
  requestAnimationFrame(animate); timer.update(time)
  const delta = Math.min(timer.getDelta(), 0.05)
  const chapter = chapters[activeIndex]
  const parallaxX = reducedMotion ? 0 : pointer.x * 0.45
  const parallaxY = reducedMotion ? 0 : pointer.y * 0.22
  cameraDesired.set(chapter.position + 8.7 + parallaxX, 6.3 + parallaxY, 12.4)
  lookDesired.set(chapter.position, 1.45, 0)
  camera.position.lerp(cameraDesired, 1 - Math.exp(-3.2 * delta))
  lookCurrent.lerp(lookDesired, 1 - Math.exp(-4 * delta)); camera.lookAt(lookCurrent)
  followLight.position.set(chapter.position + 2, 5, 3)
  manager.update(); updateHotspots()
  document.querySelector('#residentCount').textContent = `${manager.zones.size} / 3`
  if (autoTour && performance.now() > autoDeadline) setChapter(activeIndex + 1)
  renderer.render(scene, camera)
}

renderMetrics(chapters[0]); manager.reconcile(0); resize(); animate()
addEventListener('pagehide', () => {
  timer.dispose(); for (const [index, zone] of [...manager.zones]) manager.unload(index, zone); registry.dispose()
  platformGeometry.dispose(); platformMaterial.dispose(); pipelineGeometry.dispose(); pipelineMaterial.dispose(); placeholderGeometry.dispose(); proxyGeometry.dispose(); renderer.dispose()
})
