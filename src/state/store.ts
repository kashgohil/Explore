import { create } from 'zustand'

interface AppState {
  currentBiomeId: string
  loaded: boolean
  paused: boolean
  hudVisible: boolean
  /** Set transiently when leaving a biome → /place/:id, so Landing can stage
   *  the reverse-dive animation on mount. Cleared by Landing once consumed. */
  arrivedFromBiomeId: string | null
  setBiome: (id: string) => void
  setLoaded: (v: boolean) => void
  setPaused: (v: boolean) => void
  toggleHud: () => void
  setArrivedFromBiomeId: (id: string | null) => void
}

export const useApp = create<AppState>((set) => ({
  currentBiomeId: 'amazon-jungle',
  loaded: false,
  paused: false,
  hudVisible: true,
  arrivedFromBiomeId: null,
  setBiome: (id) => set({ currentBiomeId: id, loaded: false }),
  setLoaded: (v) => set({ loaded: v }),
  setPaused: (v) => set({ paused: v }),
  toggleHud: () => set((s) => ({ hudVisible: !s.hudVisible })),
  setArrivedFromBiomeId: (id) => set({ arrivedFromBiomeId: id }),
}))
