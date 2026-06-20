import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

if (!globalThis.FileReader) {
  globalThis.FileReader = class FileReader {
    async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.() }
    async readAsDataURL(blob) { const buffer = Buffer.from(await blob.arrayBuffer()); this.result = `data:${blob.type};base64,${buffer.toString('base64')}`; this.onloadend?.() }
  }
}

const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/assets')
await mkdir(outDir, { recursive: true })
const mat = (color, roughness = 0.32, metalness = 0.75, emissive = 0x000000) => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: 1.25 })
const dark = mat(0x182522, 0.28, 0.82)
const pale = mat(0xc8d8d0, 0.42, 0.55)
const green = mat(0x64f5bd, 0.18, 0.38, 0x176949)
const amber = mat(0xe4b675, 0.32, 0.7, 0x3d2008)
const add = (root, geometry, material, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], name = '') => {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...p); mesh.rotation.set(...r); mesh.scale.set(...s); mesh.name = name
  mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh
}

function windArray() {
  const root = new THREE.Group()
  add(root, new THREE.CylinderGeometry(1.1, 1.35, 0.22, 24), dark, [0, 0.11, 0])
  for (let t = 0; t < 3; t += 1) {
    const x = (t - 1) * 1.45
    add(root, new THREE.CylinderGeometry(0.07, 0.14, 2.5, 12), pale, [x, 1.35, 0])
    add(root, new THREE.BoxGeometry(0.34, 0.2, 0.18), dark, [x, 2.6, 0])
    for (let i = 0; i < 3; i += 1) add(root, new THREE.BoxGeometry(0.08, 0.82, 0.035), pale, [x, 2.6, 0.05], [0, 0, i * Math.PI * 2 / 3], [1, 1, 1], `blade-${t}-${i}`)
  }
  add(root, new THREE.TorusGeometry(1.6, 0.035, 8, 48), green, [0, 0.25, 0], [Math.PI / 2, 0, 0])
  return root
}

function electrolyzer() {
  const root = new THREE.Group()
  add(root, new THREE.BoxGeometry(3.3, 0.22, 2.1), dark, [0, 0.11, 0])
  for (let i = 0; i < 9; i += 1) add(root, new THREE.BoxGeometry(0.14, 1.75, 1.25), i % 2 ? pale : green, [-1.05 + i * 0.26, 1.05, 0])
  add(root, new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12), amber, [0, 1.72, 0], [0, 0, Math.PI / 2])
  add(root, new THREE.TorusGeometry(0.55, 0.075, 10, 36), green, [1.12, 1.08, 0], [Math.PI / 2, 0, 0])
  return root
}

function storageLoop() {
  const root = new THREE.Group()
  add(root, new THREE.BoxGeometry(3.6, 0.2, 2.3), dark, [0, 0.1, 0])
  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * 1.08
    add(root, new THREE.CylinderGeometry(0.43, 0.43, 1.8, 24), pale, [x, 1.02, 0])
    add(root, new THREE.SphereGeometry(0.43, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), pale, [x, 1.92, 0])
    add(root, new THREE.TorusGeometry(0.5, 0.045, 8, 32), green, [x, 0.78, 0], [Math.PI / 2, 0, 0])
  }
  add(root, new THREE.CylinderGeometry(0.09, 0.09, 3.1, 12), amber, [0, 1.55, 0.52], [0, 0, Math.PI / 2])
  return root
}

function fuelCellCity() {
  const root = new THREE.Group()
  add(root, new THREE.BoxGeometry(3.6, 0.2, 2.35), dark, [0, 0.1, 0])
  add(root, new THREE.BoxGeometry(1.4, 1.6, 1.25), dark, [0, 1, 0])
  for (let i = 0; i < 10; i += 1) add(root, new THREE.BoxGeometry(0.055, 1.38, 1.36), i % 2 ? green : pale, [-0.58 + i * 0.13, 1, 0])
  for (let i = 0; i < 6; i += 1) {
    const x = -1.55 + (i % 3) * 1.55
    const z = i < 3 ? -0.82 : 0.82
    const h = 0.5 + (i % 3) * 0.22
    add(root, new THREE.BoxGeometry(0.48, h, 0.46), pale, [x, h / 2 + 0.2, z])
  }
  add(root, new THREE.TorusGeometry(1.35, 0.04, 8, 48), green, [0, 0.28, 0], [Math.PI / 2, 0, 0])
  return root
}

const exporter = new GLTFExporter()
for (const [name, object] of [['wind-array.glb', windArray()], ['electrolyzer.glb', electrolyzer()], ['storage-loop.glb', storageLoop()], ['fuel-cell-city.glb', fuelCellCity()]]) {
  object.name = name.replace('.glb', '')
  const data = await exporter.parseAsync(object, { binary: true, onlyVisible: true })
  await writeFile(resolve(outDir, name), Buffer.from(data))
  console.log(`generated ${name} (${data.byteLength} bytes)`)
}
