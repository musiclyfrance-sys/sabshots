// SSIMULACRA 2 perceptual quality score, ported line by line from libjxl
// tools/ssimulacra2.cc, tools/gauss_blur.cc and lib/jxl/enc_xyb.cc
// (Copyright the JPEG XL Project Authors, BSD-3-Clause licence).
//
// Scale: 90 and above is visually lossless at normal viewing, 70 is high
// quality, 50 medium. Inputs are 8-bit sRGB pixels in RGBA order (alpha is
// ignored). The reference side is computed once, so scoring several candidate
// encodings of the same picture costs about half as much.
//
// The arithmetic copies the official tool's float32 SIMD code (fused
// multiply-adds, 4-lane blur), because in very smooth areas (skin, sky) its
// rounding moves the score by up to 1.5 points: the numbers given here are
// the ones the official ssimulacra2 program prints on the same pixels.

const NUM_SCALES = 6
const C2 = 0.0009

// Opsin absorbance matrix and bias (lib/jxl/cms/opsin_params.h).
const F = Math.fround
const M02 = F(0.078)
const M00 = F(0.3)
const M01 = F(F(1 - M02) - M00)
const M12 = F(0.078)
const M10 = F(0.23)
const M11 = F(F(1 - M12) - M10)
const M20 = F(0.24342268924547819)
const M21 = F(0.20476744424496821)
const M22 = F(F(1 - M20) - M21)
const BIAS = F(0.0037930732552754493)
const NEG_BIAS_CBRT = F(-Math.cbrt(BIAS))
const C2F = F(C2)

// 8-bit sRGB to linear light.
const TO_LINEAR = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const v = i / 255
  TO_LINEAR[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

// prettier-ignore
const WEIGHTS = [
  0.0, 0.0007376606707406586, 0.0, 0.0, 0.0007793481682867309, 0.0, 0.0, 0.0004371155730107379, 0.0,
  1.1041726426657346, 0.00066284834129271, 0.00015231632783718752, 0.0, 0.0016406437456599754, 0.0,
  1.8422455520539298, 11.441172603757666, 0.0, 0.0007989109436015163, 0.000176816438078653, 0.0,
  1.8787594979546387, 10.94906990605142, 0.0, 0.0007289346991508072, 0.9677937080626833, 0.0,
  0.00014003424285435884, 0.9981766977854967, 0.00031949755934435053, 0.0004550992113792063, 0.0, 0.0,
  0.0013648766163243398, 0.0, 0.0, 0.0, 0.0, 0.0, 7.466890328078848, 0.0, 17.445833984131262,
  0.0006235601634041466, 0.0, 0.0, 6.683678146179332, 0.00037724407979611296, 1.027889937768264,
  225.20515300849274, 0.0, 0.0, 19.213238186143016, 0.0011401524586618361, 0.001237755635509985,
  176.39317598450694, 0.0, 0.0, 24.43300999870476, 0.28520802612117757, 0.0004485436923833408, 0.0, 0.0,
  0.0, 34.77906344483772, 44.835625328877896, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0008680556573291698,
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0005313191874358747, 0.0, 0.00016533814161379112, 0.0, 0.0, 0.0, 0.0, 0.0,
  0.0004179171803251336, 0.0017290828234722833, 0.0, 0.0020827005846636437, 0.0, 0.0, 8.826982764996862,
  23.19243343998926, 0.0, 95.1080498811086, 0.9863978034400682, 0.9834382792465353, 0.0012286405048278493,
  171.2667255897307, 0.9807858872435379, 0.0, 0.0, 0.0, 0.0005130064588990679, 0.0, 0.00010854057858411537,
]

type Planes = [Float32Array, Float32Array, Float32Array]

// Recursive Gaussian (Charalampidis 2016), sigma 1.5, as CreateRecursiveGaussian.
const GAUSS = (() => {
  const sigma = 1.5
  const radius = Math.round(3.2795 * sigma + 0.2546)
  const piDiv2r = Math.PI / (2 * radius)
  const omega = [piDiv2r, 3 * piDiv2r, 5 * piDiv2r]
  const p1 = 1 / Math.tan(0.5 * omega[0])
  const p3 = -1 / Math.tan(0.5 * omega[1])
  const p5 = 1 / Math.tan(0.5 * omega[2])
  const r1 = (p1 * p1) / Math.sin(omega[0])
  const r3 = (-p3 * p3) / Math.sin(omega[1])
  const r5 = (p5 * p5) / Math.sin(omega[2])
  const rho = omega.map((o) => Math.exp(-0.5 * sigma * sigma * o * o) / radius)
  const d13 = p1 * r3 - r1 * p3
  const d35 = p3 * r5 - r3 * p5
  const d51 = p5 * r1 - r5 * p1
  const zeta15 = d35 / d13
  const zeta35 = d51 / d13
  const a = [p1, p3, p5, r1, r3, r5, zeta15, zeta35, 1]
  // Inverse of the 3x3 matrix a (row major), then beta = inv(a) * gamma.
  const det =
    a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6])
  const inv = [
    (a[4] * a[8] - a[5] * a[7]) / det,
    (a[2] * a[7] - a[1] * a[8]) / det,
    (a[1] * a[5] - a[2] * a[4]) / det,
    (a[5] * a[6] - a[3] * a[8]) / det,
    (a[0] * a[8] - a[2] * a[6]) / det,
    (a[2] * a[3] - a[0] * a[5]) / det,
    (a[3] * a[7] - a[4] * a[6]) / det,
    (a[1] * a[6] - a[0] * a[7]) / det,
    (a[0] * a[4] - a[1] * a[3]) / det,
  ]
  const gamma = [1, radius * radius - sigma * sigma, zeta15 * rho[0] + zeta35 * rho[1] + rho[2]]
  const beta = [0, 1, 2].map((i) => inv[i * 3] * gamma[0] + inv[i * 3 + 1] * gamma[1] + inv[i * 3 + 2] * gamma[2])
  const n2 = beta.map((b, i) => -b * Math.cos(omega[i] * (radius + 1)))
  const d1 = omega.map((o) => -2 * Math.cos(o))
  // Coefficients of four consecutive outputs (FastGaussian1D unrolling).
  const lanes = (f: (n: number, d: number, d2: number) => number[]) =>
    [0, 1, 2].map((i) => f(n2[i], d1[i], d1[i] * d1[i]).map(F))
  return {
    radius,
    n2: n2.map(F),
    d1: d1.map(F),
    mulIn: lanes((n, d, d2) => [n, -d * n, d2 * n - n, -d2 * d * n + 2 * d * n]),
    mulPrev: lanes((n, d, d2) => [-d, d2 - 1, -d2 * d + 2 * d, d2 * d2 - 3 * d2 + 1]),
    mulPrev2: lanes((n, d, d2) => [-1, d, -d2 + 1, d2 * d - 2 * d]),
  }
})()

// Fused multiply-add rounded once to float32, like MulAdd on NEON.
const fma = (a: number, b: number, c: number) => F(a * b + c)

// One row of FastGaussian1D: scalar start, 4 outputs at a time, scalar end.
function blurRow(src: Float32Array, row: number, w: number, dst: Float32Array): void {
  const N = GAUSS.radius
  const { mulIn, mulPrev, mulPrev2 } = GAUSS
  const prev = [0, 0, 0]
  const prev2 = [0, 0, 0]
  const o = [0, 0, 0]
  const scalar = (n: number) => {
    const l = n - N - 1
    const r = n + N - 1
    const sum = F((l >= 0 ? src[row + l] : 0) + (r < w ? src[row + r] : 0))
    for (let k = 0; k < 3; k++) {
      let out = F(sum * mulIn[k][0])
      out = fma(mulPrev2[k][0], prev2[k], out)
      prev2[k] = prev[k]
      out = fma(mulPrev[k][0], prev[k], out)
      prev[k] = out
      o[k] = out
    }
    if (n >= 0) dst[row + n] = F(o[0] + F(o[1] + o[2]))
  }
  let n = -N + 1
  const firstAligned = Math.ceil((N + 1) / 4) * 4
  for (; n < Math.min(firstAligned, w); n++) scalar(n)
  const lane = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
  for (; n < w - N + 1 - 3; n += 4) {
    const s0 = F(src[row + n - N - 1] + src[row + n + N - 1])
    const s1 = F(src[row + n - N] + src[row + n + N])
    const s2 = F(src[row + n - N + 1] + src[row + n + N + 1])
    const s3 = F(src[row + n - N + 2] + src[row + n + N + 2])
    for (let k = 0; k < 3; k++) {
      const mi = mulIn[k], mp = mulPrev[k], mq = mulPrev2[k], out = lane[k]
      for (let j = 0; j < 4; j++) {
        let v = F(s0 * mi[j])
        if (j >= 1) v = fma(mi[j - 1], s1, v)
        if (j >= 2) v = fma(mi[j - 2], s2, v)
        if (j >= 3) v = fma(mi[j - 3], s3, v)
        v = fma(mq[j], prev2[k], v)
        out[j] = fma(mp[j], prev[k], v)
      }
      prev2[k] = out[2]
      prev[k] = out[3]
    }
    for (let j = 0; j < 4; j++) dst[row + n + j] = F(lane[0][j] + F(lane[1][j] + lane[2][j]))
  }
  for (; n < w; n++) scalar(n)
}

// Horizontal then vertical pass of the recursive Gaussian, zero outside.
function blur(src: Float32Array, w: number, h: number, tmp: Float32Array, out: Float32Array): void {
  for (let y = 0; y < h; y++) blurRow(src, y * w, w, tmp)
  // Vertical (VerticalStrip): row by row, one float state per column.
  const N = GAUSS.radius
  const [n21, n23, n25] = GAUSS.n2
  const [d11, d13, d15] = GAUSS.d1
  const a1 = new Float32Array(w), a3 = new Float32Array(w), a5 = new Float32Array(w)
  const b1 = new Float32Array(w), b3 = new Float32Array(w), b5 = new Float32Array(w)
  for (let n = -N + 1; n < h; n++) {
    const top = n - N - 1
    const bottom = n + N - 1
    const tRow = top >= 0 ? top * w : -1
    const bRow = bottom < h ? bottom * w : -1
    const oRow = n * w
    for (let x = 0; x < w; x++) {
      const t = tRow >= 0 ? tmp[tRow + x] : 0
      const b = bRow >= 0 ? tmp[bRow + x] : 0
      const sum = tRow >= 0 ? F(t + b) : b
      // MulAdd(n2, sum, NegMulSub(d1, y[n-1], y[n-2]))
      const y1 = F(n21 * sum + F(-(d11 * a1[x]) - b1[x]))
      const y3 = F(n23 * sum + F(-(d13 * a3[x]) - b3[x]))
      const y5 = F(n25 * sum + F(-(d15 * a5[x]) - b5[x]))
      b1[x] = a1[x]
      b3[x] = a3[x]
      b5[x] = a5[x]
      a1[x] = y1
      a3[x] = y3
      a5[x] = y5
      if (n >= 0) out[oRow + x] = F(y1 + F(y3 + y5))
    }
  }
}

function toLinear(rgba: ArrayLike<number>, n: number): Planes {
  const r = new Float32Array(n), g = new Float32Array(n), b = new Float32Array(n)
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    r[i] = TO_LINEAR[rgba[j]]
    g[i] = TO_LINEAR[rgba[j + 1]]
    b[i] = TO_LINEAR[rgba[j + 2]]
  }
  return [r, g, b]
}

// 2x2 box average in linear light, edges clamped (Downsample).
function downsample(lin: Planes, w: number, h: number): { lin: Planes; w: number; h: number } {
  const ow = Math.ceil(w / 2), oh = Math.ceil(h / 2)
  const out: Planes = [new Float32Array(ow * oh), new Float32Array(ow * oh), new Float32Array(ow * oh)]
  for (let c = 0; c < 3; c++) {
    const src = lin[c], dst = out[c]
    for (let oy = 0; oy < oh; oy++) {
      const y0 = Math.min(oy * 2, h - 1) * w, y1 = Math.min(oy * 2 + 1, h - 1) * w
      for (let ox = 0; ox < ow; ox++) {
        const x0 = Math.min(ox * 2, w - 1), x1 = Math.min(ox * 2 + 1, w - 1)
        dst[oy * ow + ox] = F(F(F(F(src[y0 + x0] + src[y0 + x1]) + src[y1 + x0]) + src[y1 + x1]) * 0.25)
      }
    }
  }
  return { lin: out, w: ow, h: oh }
}

// CubeRootAndAdd (lib/jxl/base/fast_math-inl.h): x^(1/3) + add, float32.
const K1_3 = F(1 / 3)
const K4_3 = F(4 / 3)
const bitsF = new Float32Array(1)
const bitsI = new Int32Array(bitsF.buffer)
function cubeRootAndAdd(x: number, add: number): number {
  const xa3 = F(K1_3 * x)
  bitsF[0] = x
  const m1 = bitsI[0]
  bitsI[0] = m1 === 0 ? 0 : (0x54800000 - Math.imul(m1 >> 23, 0x002aaaaa)) | 0
  let r = bitsF[0]
  for (let i = 0; i < 3; i++) {
    const r2 = F(r * r)
    r = F(-(xa3 * F(r2 * r2)) + F(K4_3 * r))
  }
  let r2 = F(r * r)
  r = fma(K1_3, F(-(x * F(r2 * r2)) + r), r)
  r2 = F(r * r)
  return fma(r2, x, add)
}

const HALF = F(0.5), P55 = F(0.55), P42 = F(0.42), P01 = F(0.01)

// Linear sRGB to XYB (LinearRGBToXYB), then MakePositiveXYB.
function toXyb(lin: Planes, n: number): Planes {
  const [r, g, b] = lin
  const X = new Float32Array(n), Y = new Float32Array(n), B = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const R = r[i], G = g[i], Bl = b[i]
    const m0 = cubeRootAndAdd(Math.max(0, fma(M00, R, fma(M01, G, fma(M02, Bl, BIAS)))), NEG_BIAS_CBRT)
    const m1 = cubeRootAndAdd(Math.max(0, fma(M10, R, fma(M11, G, fma(M12, Bl, BIAS)))), NEG_BIAS_CBRT)
    const m2 = cubeRootAndAdd(Math.max(0, fma(M20, R, fma(M21, G, fma(M22, Bl, BIAS)))), NEG_BIAS_CBRT)
    const x = F(HALF * F(m0 - m1)), y = F(HALF * F(m0 + m1))
    B[i] = F(F(m2 - y) + P55)
    X[i] = fma(x, 14, P42)
    Y[i] = F(y + P01)
  }
  return [X, Y, B]
}

function square(src: Float32Array, out: Float32Array): void {
  for (let i = 0; i < src.length; i++) out[i] = src[i] * src[i]
}

interface RefScale {
  w: number
  h: number
  xyb: Planes
  mu: Planes
  sigma: Planes // blurred square
}

const quartic = (x: number) => {
  x *= x
  return x * x
}

export class Ssimulacra2Reference {
  readonly width: number
  readonly height: number
  private scales: RefScale[] = []

  constructor(rgba: ArrayLike<number>, width: number, height: number) {
    this.width = width
    this.height = height
    let lin = toLinear(rgba, width * height)
    let w = width, h = height
    for (let scale = 0; scale < NUM_SCALES; scale++) {
      if (w < 8 || h < 8) break
      if (scale) ({ lin, w, h } = downsample(lin, w, h))
      const n = w * h
      const xyb = toXyb(lin, n)
      const tmp = new Float32Array(n), sq = new Float32Array(n)
      const mu = [0, 1, 2].map(() => new Float32Array(n)) as Planes
      const sigma = [0, 1, 2].map(() => new Float32Array(n)) as Planes
      for (let c = 0; c < 3; c++) {
        square(xyb[c], sq)
        blur(sq, w, h, tmp, sigma[c])
        blur(xyb[c], w, h, tmp, mu[c])
      }
      this.scales.push({ w, h, xyb, mu, sigma })
    }
  }

  // Score of a distorted version of the same size (RGBA, 8-bit sRGB).
  score(rgba: ArrayLike<number>): number {
    let lin = toLinear(rgba, this.width * this.height)
    let w = this.width, h = this.height
    const ssim: number[][] = []
    const edge: number[][] = []
    for (let scale = 0; scale < this.scales.length; scale++) {
      if (scale) ({ lin, w, h } = downsample(lin, w, h))
      const ref = this.scales[scale]
      const n = w * h
      const xyb2 = toXyb(lin, n)
      const tmp = new Float32Array(n), mul = new Float32Array(n)
      const mu2 = new Float32Array(n), s22 = new Float32Array(n), s12 = new Float32Array(n)
      const avgSsim = new Array<number>(6).fill(0)
      const avgEdge = new Array<number>(12).fill(0)
      const one = 1 / n
      for (let c = 0; c < 3; c++) {
        const img1 = ref.xyb[c], img2 = xyb2[c], mu1 = ref.mu[c], s11 = ref.sigma[c]
        square(img2, mul)
        blur(mul, w, h, tmp, s22)
        for (let i = 0; i < n; i++) mul[i] = img1[i] * img2[i]
        blur(mul, w, h, tmp, s12)
        blur(img2, w, h, tmp, mu2)
        let sum0 = 0, sum1 = 0, e0 = 0, e1 = 0, e2 = 0, e3 = 0
        for (let i = 0; i < n; i++) {
          // SSIMMap (float math as in the C++ source)
          const m1 = mu1[i], m2 = mu2[i]
          const mu11 = F(m1 * m1), mu22 = F(m2 * m2), mu12 = F(m1 * m2)
          const dm = F(m1 - m2)
          const numM = F(1 - F(dm * dm))
          const numS = F(2 * F(s12[i] - mu12) + C2F)
          const denS = F(F(F(s11[i] - mu11) + F(s22[i] - mu22)) + C2F)
          let d = 1 - F(F(numM * numS) / denS)
          if (d < 0) d = 0
          sum0 += d
          sum1 += quartic(d)
          // EdgeDiffMap
          const d1 = (1 + Math.abs(F(img2[i] - m2))) / (1 + Math.abs(F(img1[i] - m1))) - 1
          if (d1 > 0) {
            e0 += d1
            e1 += quartic(d1)
          } else {
            e2 -= d1
            e3 += quartic(d1)
          }
        }
        avgSsim[c * 2] = one * sum0
        avgSsim[c * 2 + 1] = Math.sqrt(Math.sqrt(one * sum1))
        avgEdge[c * 4] = one * e0
        avgEdge[c * 4 + 1] = Math.sqrt(Math.sqrt(one * e1))
        avgEdge[c * 4 + 2] = one * e2
        avgEdge[c * 4 + 3] = Math.sqrt(Math.sqrt(one * e3))
      }
      ssim.push(avgSsim)
      edge.push(avgEdge)
    }
    // Msssim::Score
    let s = 0
    let i = 0
    for (let c = 0; c < 3; c++) {
      for (let scale = 0; scale < ssim.length; scale++) {
        for (let k = 0; k < 2; k++) {
          s += WEIGHTS[i++] * Math.abs(ssim[scale][c * 2 + k])
          s += WEIGHTS[i++] * Math.abs(edge[scale][c * 4 + k])
          s += WEIGHTS[i++] * Math.abs(edge[scale][c * 4 + k + 2])
        }
      }
    }
    s *= 0.9562382616834844
    s = 2.326765642916932 * s - 0.020884521182843837 * s * s + 6.248496625763138e-5 * s * s * s
    return s > 0 ? 100 - 10 * Math.pow(s, 0.6276336467831387) : 100
  }
}
