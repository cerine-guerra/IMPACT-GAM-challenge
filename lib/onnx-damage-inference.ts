import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import sharp from 'sharp'
import type * as OrtTypes from 'onnxruntime-node'
import type { CnnInferenceResult, DamageDetection } from './damage-triage'

const DEFAULT_MODELS_BASE_URL =
  'https://huggingface.co/spaces/cerine-guerra/impact-gam-damage-ai/resolve/main/models'

const CACHE_DIR = path.join(os.tmpdir(), 'impact-gam-models-v2-yolo11s')

const DETECTOR_CLASSES = [
  'dent',
  'scratch',
  'crack',
  'shattered_glass',
  'broken_lamp',
  'flat_tire',
] as const

type SeverityMeta = {
  model_version: string
  classes: ('no_damage' | 'minor' | 'moderate' | 'severe')[]
  img_size: number
  mean: [number, number, number]
  std: [number, number, number]
  temperature: number
}

const DEFAULT_META: SeverityMeta = {
  model_version: 'impact-gam-severity-convnext-tiny-v1',
  classes: ['no_damage', 'minor', 'moderate', 'severe'],
  img_size: 256,
  mean: [0.485, 0.456, 0.406],
  std: [0.229, 0.224, 0.225],
  temperature: 1.1273,
}

// Warm-instance singletons across requests in Vercel/Node
let cachedOrt: typeof OrtTypes | null = null
let cachedMeta: SeverityMeta | null = null
let cachedSeveritySession: OrtTypes.InferenceSession | null = null
let cachedDetectorSession: OrtTypes.InferenceSession | null = null
let initPromise: Promise<void> | null = null

function getModelsBaseUrl(): string {
  return (
    process.env.AI_MODELS_BASE_URL?.trim().replace(/\/$/, '') ||
    DEFAULT_MODELS_BASE_URL
  )
}

async function ensureFileCached(fileName: string): Promise<string> {
  await fsp.mkdir(CACHE_DIR, { recursive: true })
  const dest = path.join(CACHE_DIR, fileName)
  if (fs.existsSync(dest)) {
    const stat = await fsp.stat(dest)
    if (stat.size > 100) return dest
  }

  const url = `${getModelsBaseUrl()}/${fileName}`
  let lastErr: unknown = null
  for (let attempt = 1; attempt <= 3; attempt++) {
    const tmpDest = `${dest}.${process.pid}.${Date.now()}.${attempt}.tmp`
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(120_000),
      })
      if (!res.ok || !res.body) {
        throw new Error(`Failed to download model ${fileName} (HTTP ${res.status})`)
      }
      await pipeline(
        Readable.fromWeb(
          res.body as unknown as Parameters<typeof Readable.fromWeb>[0]
        ),
        fs.createWriteStream(tmpDest)
      )
      await fsp.rename(tmpDest, dest)
      return dest
    } catch (err) {
      lastErr = err
      await fsp.unlink(tmpDest).catch(() => {})
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 800 * attempt))
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Download failed for ${fileName}`)
}

async function ensureModelsLoaded(): Promise<{
  ort: typeof OrtTypes
  meta: SeverityMeta
  severitySession: OrtTypes.InferenceSession
  detectorSession: OrtTypes.InferenceSession | null
}> {
  if (cachedOrt && cachedSeveritySession && cachedMeta) {
    return {
      ort: cachedOrt,
      meta: cachedMeta,
      severitySession: cachedSeveritySession,
      detectorSession: cachedDetectorSession,
    }
  }

  if (!initPromise) {
    initPromise = (async () => {
      const [ortMod, metaPath, sevPath, detPath] = await Promise.all([
        import('onnxruntime-node'),
        ensureFileCached('severity_meta.json').catch(() => null),
        ensureFileCached('severity_cnn.onnx'),
        ensureFileCached('damage_detector.onnx').catch(() => null),
      ])
      cachedOrt = ortMod

      if (metaPath) {
        try {
          const raw = await fsp.readFile(metaPath, 'utf8')
          cachedMeta = { ...DEFAULT_META, ...JSON.parse(raw) }
        } catch {
          cachedMeta = DEFAULT_META
        }
      } else {
        cachedMeta = DEFAULT_META
      }

      const sessionOpts: OrtTypes.InferenceSession.SessionOptions = {
        executionProviders: ['cpu'],
        intraOpNumThreads: 2,
        interOpNumThreads: 1,
        graphOptimizationLevel: 'basic',
      }

      cachedSeveritySession = await ortMod.InferenceSession.create(
        sevPath,
        sessionOpts
      )

      if (detPath) {
        try {
          cachedDetectorSession = await ortMod.InferenceSession.create(
            detPath,
            sessionOpts
          )
        } catch (err) {
          console.error('Optional CarDD detector load failed:', err)
          cachedDetectorSession = null
        }
      }
    })().catch((err) => {
      initPromise = null
      throw err
    })
  }

  await initPromise

  if (!cachedOrt || !cachedSeveritySession || !cachedMeta) {
    throw new Error('Severity CNN ONNX session failed to initialize')
  }

  return {
    ort: cachedOrt,
    meta: cachedMeta,
    severitySession: cachedSeveritySession,
    detectorSession: cachedDetectorSession,
  }
}

async function assessImageQuality(
  imageBuffer: Buffer,
  origWidth: number,
  origHeight: number
): Promise<{ ok: boolean; warnings: string[] }> {
  const warnings: string[] = []
  if (origWidth < 160 || origHeight < 160) {
    warnings.push('low_resolution')
  }

  const graySize = 256
  const { data } = await sharp(imageBuffer)
    .rotate()
    .greyscale()
    .resize(graySize, graySize, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })

  let sum = 0
  for (let i = 0; i < data.length; i++) sum += data[i]
  const meanLuma = sum / data.length
  if (meanLuma < 25) warnings.push('too_dark')
  else if (meanLuma > 235) warnings.push('overexposed')

  // 2D Laplacian variance sharpness check
  let lapSum = 0
  let lapSqSum = 0
  let count = 0
  for (let y = 1; y < graySize - 1; y++) {
    for (let x = 1; x < graySize - 1; x++) {
      const idx = y * graySize + x
      const v =
        -4 * data[idx] +
        data[idx - graySize] +
        data[idx + graySize] +
        data[idx - 1] +
        data[idx + 1]
      lapSum += v
      lapSqSum += v * v
      count++
    }
  }
  const lapMean = lapSum / count
  const sharpness = lapSqSum / count - lapMean * lapMean
  if (sharpness < 35) warnings.push('blurry_image')

  return { ok: warnings.length === 0, warnings }
}

function computeIou(a: [number, number, number, number], b: [number, number, number, number]): number {
  const x1 = Math.max(a[0], b[0])
  const y1 = Math.max(a[1], b[1])
  const x2 = Math.min(a[2], b[2])
  const y2 = Math.min(a[3], b[3])
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1)
  const areaA = Math.max(0, (a[2] - a[0]) * (a[3] - a[1]))
  const areaB = Math.max(0, (b[2] - b[0]) * (b[3] - b[1]))
  return inter / Math.max(areaA + areaB - inter, 1e-6)
}

function nms(
  boxes: [number, number, number, number][],
  scores: number[],
  iouThresh = 0.45
): number[] {
  const order = scores
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.i)
  const keep: number[] = []
  while (order.length > 0) {
    const cur = order.shift()!
    keep.push(cur)
    for (let j = order.length - 1; j >= 0; j--) {
      if (computeIou(boxes[cur], boxes[order[j]]) > iouThresh) {
        order.splice(j, 1)
      }
    }
  }
  return keep
}

async function runSeverityModel(
  ort: typeof OrtTypes,
  orientedBuffer: Buffer,
  meta: SeverityMeta,
  session: OrtTypes.InferenceSession
) {
  const sz = meta.img_size || 256
  const [origRaw, flipRaw] = await Promise.all([
    sharp(orientedBuffer)
      .toColourspace('srgb')
      .removeAlpha()
      .resize(sz, sz, { fit: 'fill', kernel: sharp.kernel.cubic })
      .raw()
      .toBuffer(),
    sharp(orientedBuffer)
      .flop()
      .toColourspace('srgb')
      .removeAlpha()
      .resize(sz, sz, { fit: 'fill', kernel: sharp.kernel.cubic })
      .raw()
      .toBuffer(),
  ])

  const plane = sz * sz
  const [m0, m1, m2] = meta.mean
  const [s0, s1, s2] = meta.std

  // Batch=2 Test-Time Augmentation (original + horizontal flip) for higher accuracy
  const floatData = new Float32Array(2 * 3 * plane)
  const buffers = [origRaw, flipRaw]
  for (let bIdx = 0; bIdx < 2; bIdx++) {
    const data = buffers[bIdx]
    const base = bIdx * 3 * plane
    for (let i = 0; i < plane; i++) {
      const r = data[i * 3] / 255
      const g = data[i * 3 + 1] / 255
      const b = data[i * 3 + 2] / 255
      floatData[base + i] = (r - m0) / s0
      floatData[base + plane + i] = (g - m1) / s1
      floatData[base + 2 * plane + i] = (b - m2) / s2
    }
  }

  const inputName = session.inputNames[0]
  const tensor = new ort.Tensor('float32', floatData, [2, 3, sz, sz])
  const outputs = await session.run({ [inputName]: tensor })
  const allLogits = outputs[session.outputNames[0]].data as Float32Array
  const numClasses = meta.classes.length

  // Average logits across original and horizontally flipped views
  const avgLogits = Array.from({ length: numClasses }, (_, c) => {
    return (allLogits[c] + allLogits[numClasses + c]) / 2
  })

  const temp = Math.max(0.1, Number(meta.temperature) || 1.0)
  const scaled = avgLogits.map((v) => v / temp)
  const maxLogit = Math.max(...scaled)
  const exps = scaled.map((v) => Math.exp(v - maxLogit))
  const sumExp = exps.reduce((a, b) => a + b, 0)
  const probs = exps.map((v) => v / sumExp)

  let topIdx = 0
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[topIdx]) topIdx = i
  }

  const probabilities: Record<string, number> = {}
  meta.classes.forEach((cls, idx) => {
    probabilities[cls] = Number((probs[idx] ?? 0).toFixed(4))
  })

  return {
    severity: meta.classes[topIdx],
    confidence: Number((probs[topIdx] ?? 0).toFixed(4)),
    probabilities,
  }
}

// Per-class tuned thresholds: subtle dents/cracks need lower recall thresholds, while flat_tire needs stricter precision to avoid flagging normal parked wheels
const CLASS_CONF_THRESHOLDS: Record<number, number> = {
  0: 0.16, // dent
  1: 0.18, // scratch
  2: 0.16, // crack
  3: 0.28, // shattered_glass
  4: 0.22, // broken_lamp
  5: 0.48, // flat_tire
}

async function runCarddDetector(
  ort: typeof OrtTypes,
  orientedBuffer: Buffer,
  origWidth: number,
  origHeight: number,
  session: OrtTypes.InferenceSession | null
): Promise<{ detections: DamageDetection[]; affectedAreaPct: number }> {
  if (!session) return { detections: [], affectedAreaPct: 0 }

  const target = 640
  const scale = Math.min(target / origWidth, target / origHeight)
  const newW = Math.round(origWidth * scale)
  const newH = Math.round(origHeight * scale)
  const padX = Math.floor((target - newW) / 2)
  const padY = Math.floor((target - newH) / 2)

  const letterbox = (buf: Buffer, flip: boolean) => {
    let p = sharp(buf)
    if (flip) p = p.flop()
    return p
      .toColourspace('srgb')
      .removeAlpha()
      .resize(newW, newH, { fit: 'fill' })
      .extend({
        top: padY,
        bottom: target - newH - padY,
        left: padX,
        right: target - newW - padX,
        background: { r: 114, g: 114, b: 114 },
      })
      .raw()
      .toBuffer()
  }

  // Test-Time Augmentation (original + horizontal flip) improves recall on subtle dents/scratches
  const [origData, flipData] = await Promise.all([
    letterbox(orientedBuffer, false),
    letterbox(orientedBuffer, true),
  ])

  const plane = target * target
  const inputName = session.inputNames[0]
  const numClasses = DETECTOR_CLASSES.length

  const byClass = new Map<
    number,
    { boxes: [number, number, number, number][]; scores: number[] }
  >()

  const runPass = async (data: Buffer, isFlipped: boolean) => {
    const floatData = new Float32Array(3 * plane)
    for (let i = 0; i < plane; i++) {
      floatData[i] = data[i * 3] / 255
      floatData[plane + i] = data[i * 3 + 1] / 255
      floatData[2 * plane + i] = data[i * 3 + 2] / 255
    }
    const tensor = new ort.Tensor('float32', floatData, [1, 3, target, target])
    const outputs = await session.run({ [inputName]: tensor })
    const outTensor = outputs[session.outputNames[0]]
    const raw = outTensor.data as Float32Array
    const dims = outTensor.dims // [1, 10, 8400]
    const numRows = dims[1]
    const numAnchors = dims[2]
    if (numRows < 4 + numClasses) return

    for (let a = 0; a < numAnchors; a++) {
      let bestCid = 0
      let bestScore = raw[4 * numAnchors + a]
      for (let c = 1; c < numClasses; c++) {
        const s = raw[(4 + c) * numAnchors + a]
        if (s > bestScore) {
          bestScore = s
          bestCid = c
        }
      }
      const thresh = CLASS_CONF_THRESHOLDS[bestCid] ?? 0.22
      if (bestScore < thresh) continue

      const cx = raw[0 * numAnchors + a]
      const cy = raw[1 * numAnchors + a]
      const bw = raw[2 * numAnchors + a]
      const bh = raw[3 * numAnchors + a]

      let x1 = Math.max(0, Math.min(1, (cx - bw / 2 - padX) / scale / origWidth))
      const y1 = Math.max(0, Math.min(1, (cy - bh / 2 - padY) / scale / origHeight))
      let x2 = Math.max(0, Math.min(1, (cx + bw / 2 - padX) / scale / origWidth))
      const y2 = Math.max(0, Math.min(1, (cy + bh / 2 - padY) / scale / origHeight))

      if (isFlipped) {
        const nx1 = 1 - x2
        const nx2 = 1 - x1
        x1 = nx1
        x2 = nx2
      }

      let bucket = byClass.get(bestCid)
      if (!bucket) {
        bucket = { boxes: [], scores: [] }
        byClass.set(bestCid, bucket)
      }
      bucket.boxes.push([x1, y1, x2, y2])
      bucket.scores.push(bestScore)
    }
  }

  await runPass(origData, false)
  await runPass(flipData, true)

  const detections: DamageDetection[] = []
  for (const [cid, bucket] of byClass.entries()) {
    const keep = nms(bucket.boxes, bucket.scores, 0.45)
    for (const k of keep) {
      const b = bucket.boxes[k]
      detections.push({
        label: DETECTOR_CLASSES[cid],
        confidence: Number(bucket.scores[k].toFixed(4)),
        bbox_norm: [
          Number(b[0].toFixed(4)),
          Number(b[1].toFixed(4)),
          Number(b[2].toFixed(4)),
          Number(b[3].toFixed(4)),
        ],
      })
    }
  }

  detections.sort((a, b) => b.confidence - a.confidence)
  const topDetections = detections.slice(0, 15)

  // Union affected area % on 100x100 raster grid
  const grid = new Uint8Array(100 * 100)
  for (const det of topDetections) {
    const [bx1, by1, bx2, by2] = det.bbox_norm
    const gx1 = Math.floor(bx1 * 100)
    const gx2 = Math.min(100, Math.max(gx1 + 1, Math.floor(bx2 * 100)))
    const gy1 = Math.floor(by1 * 100)
    const gy2 = Math.min(100, Math.max(gy1 + 1, Math.floor(by2 * 100)))
    for (let y = gy1; y < gy2; y++) {
      for (let x = gx1; x < gx2; x++) {
        grid[y * 100 + x] = 1
      }
    }
  }
  let filled = 0
  for (let i = 0; i < grid.length; i++) filled += grid[i]
  const affectedAreaPct = Number(((filled / grid.length) * 100).toFixed(2))

  return { detections: topDetections, affectedAreaPct }
}

/**
 * Runs both trained ONNX models (ConvNeXt-Tiny Severity CNN + CarDD YOLOv8n Detector)
 * directly in Node/Vercel using cached Hugging Face CDN models in /tmp.
 */
export async function runLocalOnnxDamageInference(
  imageBuffer: Buffer
): Promise<CnnInferenceResult> {
  const t0 = performance.now()
  const { ort, meta, severitySession, detectorSession } = await ensureModelsLoaded()

  // Apply EXIF orientation once and get true dimensions
  const oriented = await sharp(imageBuffer)
    .rotate()
    .jpeg({ quality: 95 })
    .toBuffer({ resolveWithObject: true })

  const origWidth = oriented.info.width
  const origHeight = oriented.info.height

  const [quality, sevRes, detRes] = await Promise.all([
    assessImageQuality(oriented.data, origWidth, origHeight),
    runSeverityModel(ort, oriented.data, meta, severitySession),
    runCarddDetector(ort, oriented.data, origWidth, origHeight, detectorSession),
  ])

  const inferenceMs = Math.round(performance.now() - t0)

  return {
    model_version: meta.model_version,
    severity: sevRes.severity,
    confidence: sevRes.confidence,
    probabilities: sevRes.probabilities,
    detections: detRes.detections,
    affected_area_pct: detRes.affectedAreaPct,
    image_quality_ok: quality.ok,
    quality_warnings: quality.warnings,
    inference_ms: inferenceMs,
  }
}
