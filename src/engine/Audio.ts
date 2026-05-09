import { Howl } from 'howler'
import type { AudioConfig } from './types'

let current: Howl | null = null

export function startAmbience(cfg: AudioConfig) {
  stopAmbience()
  if (!cfg.ambience) return
  current = new Howl({
    src: [cfg.ambience],
    loop: true,
    volume: cfg.volume,
    html5: true,
  })
  current.play()
}

export function stopAmbience() {
  if (current) {
    current.fade(current.volume(), 0, 400)
    const c = current
    setTimeout(() => c.unload(), 500)
    current = null
  }
}
