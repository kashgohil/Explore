import type { GeoCoord } from '@/engine/types'

/**
 * Approximate Amazon basin perimeter — ~30 vertices traced counter-clockwise
 * starting from the Colombian Andes, descending along the Andean foothills,
 * crossing the southern basin (Bolivia → Mato Grosso → Tocantins), reaching
 * the Atlantic at the Pará/Amapá coast, and looping back along the Guiana
 * shield through Venezuela.
 *
 * This is a hand-tuned simplification of the WWF / RAISG Amazon biome
 * outline — accurate enough to read as the Amazon at globe scale. For a
 * higher-fidelity boundary, drop a simplified GeoJSON of the WWF "NT0103"
 * (Caquetá moist forests + neighbours) or the RAISG "Limites_Amazonia"
 * dataset into /public/geo/amazon.json and load it instead.
 */
export const AMAZON_GEOFENCE: GeoCoord[] = [
  { lat:  3.0, lon: -77.5 }, // Colombian Andes (NW)
  { lat:  1.5, lon: -77.0 },
  { lat: -1.0, lon: -77.2 }, // Ecuadorian Amazon
  { lat: -4.5, lon: -77.5 }, // Northern Peruvian Andes
  { lat: -7.5, lon: -76.8 },
  { lat: -10.5, lon: -75.0 },
  { lat: -12.5, lon: -73.0 },
  { lat: -13.5, lon: -69.5 }, // Peru/Bolivia border
  { lat: -14.5, lon: -66.0 },
  { lat: -15.5, lon: -62.5 }, // Bolivian Amazonia (eastern edge)
  { lat: -16.0, lon: -58.5 }, // Pantanal fringe
  { lat: -15.0, lon: -54.5 }, // Mato Grosso south
  { lat: -13.0, lon: -50.5 },
  { lat: -10.5, lon: -48.5 }, // Tocantins
  { lat:  -8.0, lon: -47.0 },
  { lat:  -5.5, lon: -45.5 }, // Maranhão
  { lat:  -2.8, lon: -44.5 }, // São Luís region
  { lat:  -1.0, lon: -47.5 }, // Belém / Pará coast
  { lat:   0.5, lon: -50.5 }, // Amapá river mouth
  { lat:   3.5, lon: -51.5 }, // Cabo Orange
  { lat:   4.5, lon: -53.5 },
  { lat:   5.5, lon: -57.0 }, // Guianas
  { lat:   5.5, lon: -61.0 }, // Roraima / Guiana shield
  { lat:   4.5, lon: -64.0 },
  { lat:   5.0, lon: -67.0 }, // Venezuela (Amazonas state)
  { lat:   3.5, lon: -69.5 },
  { lat:   2.0, lon: -71.0 }, // Colombia / Vaupés
  { lat:   1.5, lon: -73.5 },
  { lat:   2.5, lon: -76.0 },
]
