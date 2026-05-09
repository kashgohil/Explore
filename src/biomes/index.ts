import type { BiomeModule } from '@/engine/types'
import * as amazon from './amazon-jungle'

export const BIOMES: Record<string, BiomeModule> = {
  [amazon.module.config.id]: amazon.module,
}
