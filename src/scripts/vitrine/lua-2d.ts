import type { Lua, Renderizador } from './lua-gl'

const COR = '/lua/cor.webp'
const PIXELS_MAXIMOS = 4.2e6
const TAMANHO_SPRITE = 384

let spritePromise: Promise<HTMLCanvasElement | null> | null = null

function gerarSpriteEsferico(): Promise<HTMLCanvasElement | null> {
  if (spritePromise !== null) return spritePromise
  spritePromise = new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      try {
        const tw = img.naturalWidth
        const th = img.naturalHeight
        const texCanvas = document.createElement('canvas')
        texCanvas.width = tw
        texCanvas.height = th
        const tctx = texCanvas.getContext('2d')
        if (!tctx) {
          resolve(null)
          return
        }
        tctx.drawImage(img, 0, 0)
        const texData = tctx.getImageData(0, 0, tw, th).data

        const out = document.createElement('canvas')
        out.width = TAMANHO_SPRITE
        out.height = TAMANHO_SPRITE
        const octx = out.getContext('2d')
        if (!octx) {
          resolve(null)
          return
        }
        const imgOut = octx.createImageData(TAMANHO_SPRITE, TAMANHO_SPRITE)
        const dst = imgOut.data
        const metade = TAMANHO_SPRITE / 2

        for (let y = 0; y < TAMANHO_SPRITE; y++) {
          const dy = (y + 0.5 - metade) / metade
          for (let x = 0; x < TAMANHO_SPRITE; x++) {
            const dx = (x + 0.5 - metade) / metade
            const r2 = dx * dx + dy * dy
            const idx = (y * TAMANHO_SPRITE + x) * 4
            if (r2 > 1) {
              dst[idx + 3] = 0
              continue
            }
            const z = Math.sqrt(1 - r2)
            const lon = Math.atan2(dx, z)
            const lat = Math.asin(Math.max(-1, Math.min(1, -dy)))
            const u = 0.5 + lon / (2 * Math.PI)
            const v = 0.5 - lat / Math.PI
            const tx = Math.min(tw - 1, Math.max(0, Math.floor(u * tw)))
            const ty = Math.min(th - 1, Math.max(0, Math.floor(v * th)))
            const srcIdx = (ty * tw + tx) * 4
            // Sombreamento esférico suave (Lommel-Seeliger simplificado para o sprite base)
            const bordo = 0.72 + 0.28 * z
            dst[idx] = Math.round(texData[srcIdx]! * bordo)
            dst[idx + 1] = Math.round(texData[srcIdx + 1]! * bordo)
            dst[idx + 2] = Math.round(texData[srcIdx + 2]! * bordo)
            dst[idx + 3] = 255
          }
        }
        octx.putImageData(imgOut, 0, 0)
        resolve(out)
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = COR
  })
  return spritePromise
}

/**
 * Renderizador de reserva em Canvas 2D para computadores sem aceleração WebGL:
 * projeta a mesma textura da NASA (/lua/cor.webp) na esfera e desenha o halo,
 * a fase crescente e o limbo iluminado com 60fps em CPU.
 */
export function criarRenderizador2D(canvas: HTMLCanvasElement): Renderizador | null {
  let ctx: CanvasRenderingContext2D | null
  try {
    ctx = canvas.getContext('2d', { alpha: true })
  } catch {
    ctx = null
  }
  if (ctx === null) return null
  const C = ctx

  let w = 0
  let h = 0
  let dpr = 1
  let sprite: HTMLCanvasElement | null = null

  const pronto = gerarSpriteEsferico().then((s) => {
    sprite = s
    return s !== null
  })

  function medir(): void {
    const cssW = canvas.clientWidth || window.innerWidth
    const cssH = canvas.clientHeight || window.innerHeight
    const rawDpr = Math.min(window.devicePixelRatio || 1, 2)
    const pixels = cssW * cssH * rawDpr * rawDpr
    dpr = pixels > PIXELS_MAXIMOS ? Math.sqrt(PIXELS_MAXIMOS / Math.max(1, cssW * cssH)) : rawDpr
    w = Math.max(1, Math.round(cssW * dpr))
    h = Math.max(1, Math.round(cssH * dpr))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  function desenhar(luas: readonly Lua[]): boolean {
    if (w === 0 || h === 0) medir()
    C.clearRect(0, 0, w, h)
    for (const lua of luas) {
      const cx = lua.cx * dpr
      const cy = lua.cy * dpr
      const r = lua.r * dpr
      if (r <= 1) continue

      const halo = lua.halo ?? 0
      const anel = lua.anel ?? 0
      const aro = lua.aro ?? 0
      const claro = lua.claro ?? false
      const [tr, tg, tb] = lua.tom ?? [1, 0.98, 0.93]
      const thetaRad = (lua.theta * Math.PI) / 180
      const phiRad = ((lua.phi ?? 0) * Math.PI) / 180

      // Direção da luz na tela (para posicionar o crescente)
      const sx = Math.sin(thetaRad) * Math.sin(phiRad)
      const sy = -Math.sin(thetaRad) * Math.cos(phiRad)
      const sz = Math.cos(thetaRad)

      // 1. Halo externo
      if (halo > 0.01 && !claro) {
        const gHalo = C.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.34)
        gHalo.addColorStop(0, `rgba(${Math.round(220 * tr)}, ${Math.round(228 * tg)}, ${Math.round(240 * tb)}, ${(0.22 * halo).toFixed(3)})`)
        gHalo.addColorStop(0.5, `rgba(${Math.round(200 * tr)}, ${Math.round(210 * tg)}, ${Math.round(230 * tb)}, ${(0.07 * halo).toFixed(3)})`)
        gHalo.addColorStop(1, 'rgba(0,0,0,0)')
        C.fillStyle = gHalo
        C.beginPath()
        C.arc(cx, cy, r * 1.34, 0, Math.PI * 2)
        C.fill()
      }

      // 2. Disco lunar recortado
      C.save()
      C.beginPath()
      C.arc(cx, cy, r, 0, Math.PI * 2)
      C.clip()

      // Base escura (lado noturno + luz cinérea azulada)
      const gBase = C.createRadialGradient(cx, cy, 0, cx, cy, r)
      gBase.addColorStop(0, claro ? '#2b303a' : '#161b24')
      gBase.addColorStop(1, claro ? '#1d222b' : '#0d1016')
      C.fillStyle = gBase
      C.fillRect(cx - r, cy - r, r * 2, r * 2)

      // Textura real da NASA (luz cinérea sutil no disco inteiro)
      if (sprite !== null) {
        C.save()
        C.globalAlpha = claro ? 0.38 : 0.24
        C.drawImage(sprite, cx - r, cy - r, r * 2, r * 2)
        C.restore()
      }

      // 3. Iluminação de fase (crescente) com a textura da NASA acesa no lado do Sol
      const ilum = Math.max(0, Math.min(1, (1 - Math.cos(thetaRad)) * 0.5))
      const deslocX = sx * r * (0.28 + 0.52 * (1 - ilum))
      const deslocY = sy * r * (0.28 + 0.52 * (1 - ilum))

      if (sprite !== null) {
        // Recorta a região iluminada usando composição em camada auxiliar no próprio clipping
        const gLuz = C.createRadialGradient(
          cx + sx * r * 0.85,
          cy + sy * r * 0.85,
          r * 0.05,
          cx - deslocX,
          cy - deslocY,
          r * (1.08 - 0.12 * Math.max(0, -sz)),
        )
        const forca = 0.55 + 0.45 * Math.max(aro, ilum)
        gLuz.addColorStop(0, `rgba(${Math.round(240 * tr)}, ${Math.round(242 * tg)}, ${Math.round(246 * tb)}, ${(0.82 * forca).toFixed(3)})`)
        gLuz.addColorStop(0.68, `rgba(${Math.round(215 * tr)}, ${Math.round(220 * tg)}, ${Math.round(230 * tb)}, ${(0.35 * forca).toFixed(3)})`)
        gLuz.addColorStop(1, 'rgba(0,0,0,0)')
        C.globalCompositeOperation = 'lighter'
        C.fillStyle = gLuz
        C.fillRect(cx - r, cy - r, r * 2, r * 2)

        // Reforça a textura da NASA sobre a parte iluminada
        C.globalCompositeOperation = 'source-atop'
        C.globalAlpha = 0.52
        C.drawImage(sprite, cx - r, cy - r, r * 2, r * 2)
        C.globalCompositeOperation = 'source-over'
        C.globalAlpha = 1
      }

      // 4. Anel fino do limbo aceso (aro / eclipse)
      if (aro > 0.02 || anel > 0.02) {
        const gAro = C.createRadialGradient(cx, cy, r * 0.94, cx, cy, r)
        const opAro = Math.min(0.9, 0.35 * aro + 0.55 * anel)
        gAro.addColorStop(0, 'rgba(235, 240, 248, 0)')
        gAro.addColorStop(0.75, `rgba(235, 240, 248, ${(opAro * 0.45).toFixed(3)})`)
        gAro.addColorStop(1, `rgba(248, 250, 255, ${opAro.toFixed(3)})`)
        C.fillStyle = gAro
        C.fillRect(cx - r, cy - r, r * 2, r * 2)
      }

      C.restore()
    }
    return true
  }

  return {
    desenhar,
    medir,
    pronto,
    perdido: false,
  }
}
