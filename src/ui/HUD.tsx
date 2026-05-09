import { useLocation } from 'wouter'
import { useApp } from '@/state/store'
import { BIOMES } from '@/biomes'

export function HUD() {
  const biomeId = useApp((s) => s.currentBiomeId)
  const visible = useApp((s) => s.hudVisible)
  const [, navigate] = useLocation()
  const setArrivedFromBiomeId = useApp((s) => s.setArrivedFromBiomeId)
  const cfg = BIOMES[biomeId].config

  if (!visible) return null

  const handleLeave = () => {
    // Tell Landing to stage the reverse-dive on mount.
    setArrivedFromBiomeId(biomeId)
    navigate(`/place/${biomeId}`)
  }

  return (
    <>
      <button style={styles.exit} onClick={handleLeave}>
        ← Leave
      </button>
      <div style={styles.root}>
        <div style={styles.kicker}>EXPLORING</div>
        <div style={styles.title}>{cfg.name}</div>
        <div style={styles.controls}>
          <span style={styles.key}>Click</span> to look ·{' '}
          <span style={styles.key}>WASD</span> walk ·{' '}
          <span style={styles.key}>Shift</span> run ·{' '}
          <span style={styles.key}>Space</span> jump
        </div>
      </div>
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  exit: {
    position: 'fixed', top: 22, left: 22, zIndex: 10,
    background: 'rgba(0,0,0,0.45)',
    border: '1px solid rgba(255,255,255,0.2)',
    color: '#eef3ff', borderRadius: 4,
    padding: '8px 14px',
    fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
    cursor: 'pointer', backdropFilter: 'blur(6px)',
  },
  root: {
    position: 'fixed', left: 22, bottom: 22, maxWidth: 420,
    color: '#eaf3e6', textShadow: '0 1px 4px rgba(0,0,0,0.7)',
    pointerEvents: 'none', userSelect: 'none',
  },
  kicker: {
    fontFamily: 'var(--font-display)',
    fontSize: 10, letterSpacing: 4, opacity: 0.55,
    textTransform: 'uppercase', marginBottom: 6,
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: 26, fontWeight: 600, letterSpacing: -0.4, lineHeight: 1.1,
  },
  controls: { fontSize: 11, marginTop: 14, opacity: 0.7, letterSpacing: 0.5 },
  key: {
    background: 'rgba(255,255,255,0.12)',
    border: '1px solid rgba(255,255,255,0.22)',
    borderRadius: 3, padding: '1px 6px', margin: '0 3px',
    fontFamily: 'ui-monospace, SFMono-Regular, monospace',
    fontSize: 10,
  },
}
