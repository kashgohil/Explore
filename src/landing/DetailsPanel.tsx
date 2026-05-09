import type { BiomeConfig } from '@/engine/types'

interface Props {
  biome: BiomeConfig
  onExplore: () => void
  onBack: () => void
}

export function DetailsPanel({ biome, onExplore, onBack }: Props) {
  return (
    <>
      <button style={styles.back} onClick={onBack} aria-label="Back to globe">
        ← Back
      </button>

      <aside style={styles.card}>
        <div style={styles.coords}>
          {fmt(biome.location.lat, 'N', 'S')} · {fmt(biome.location.lon, 'E', 'W')}
        </div>

        <h2 style={styles.title}>{biome.name}</h2>

        <p style={styles.body}>{biome.longDescription}</p>

        <ul style={styles.facts}>
          {biome.facts.slice(0, 3).map((f) => (
            <li key={f} style={styles.fact}>
              <span style={styles.factDot} />
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <button
          style={styles.cta}
          onClick={onExplore}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-soft)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent)' }}
        >
          <span>Explore {biome.name}</span>
          <span style={styles.ctaArrow}>→</span>
        </button>
      </aside>
    </>
  )
}

function fmt(v: number, pos: string, neg: string): string {
  const a = Math.abs(v).toFixed(2)
  return `${a}° ${v >= 0 ? pos : neg}`
}

const styles: Record<string, React.CSSProperties> = {
  back: {
    position: 'absolute', top: 24, left: 24, zIndex: 5,
    background: 'rgba(8,12,20,0.55)',
    border: '1px solid rgba(255,255,255,0.16)',
    color: '#eef3ff',
    padding: '8px 14px', borderRadius: 4,
    fontFamily: 'inherit',
    fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
    cursor: 'pointer', backdropFilter: 'blur(6px)',
    pointerEvents: 'auto',
  },
  card: {
    position: 'absolute',
    right: 48, bottom: 40,
    width: 'min(560px, 44vw)',
    color: '#eef3ff',
    pointerEvents: 'auto',
    display: 'flex', flexDirection: 'column',
    textShadow: '0 1px 18px rgba(0,0,0,0.55)',
  },
  coords: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11, letterSpacing: 1.5,
    color: 'var(--accent)', marginBottom: 10,
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: 36, fontWeight: 600, lineHeight: 1.05,
    margin: 0, letterSpacing: -0.8,
  },
  body: {
    fontSize: 14, lineHeight: 1.65, opacity: 0.82,
    marginTop: 18, marginBottom: 22,
  },
  facts: {
    listStyle: 'none', padding: 0, margin: '0 0 28px 0',
    display: 'flex', flexDirection: 'column', gap: 10,
  },
  fact: {
    display: 'flex', gap: 12, alignItems: 'baseline',
    fontSize: 13, lineHeight: 1.5, opacity: 0.75,
  },
  factDot: {
    flexShrink: 0,
    width: 4, height: 4, borderRadius: 999,
    background: 'var(--accent)', marginTop: 7,
    boxShadow: '0 0 6px var(--accent-glow)',
  },
  cta: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 22px',
    background: 'var(--accent)',
    border: '1px solid var(--accent)',
    borderRadius: 4, color: '#0b1418',
    fontFamily: 'inherit',
    fontSize: 13, fontWeight: 600, letterSpacing: 2.5,
    textTransform: 'uppercase',
    cursor: 'pointer',
    transition: 'background 200ms ease',
  },
  ctaArrow: { fontSize: 15, opacity: 0.9 },
}
