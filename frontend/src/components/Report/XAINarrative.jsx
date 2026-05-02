export default function XAINarrative({ narrative = '', findings = [] }) {
  const impactColors = {
    high: { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'rgba(239, 68, 68, 0.2)' },
    medium: { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.2)' },
    low: { bg: 'rgba(100, 116, 139, 0.1)', color: '#94a3b8', border: 'rgba(100, 116, 139, 0.2)' },
  }

  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '16px' }}>
        💡 Explainability (XAI)
      </h3>

      {/* Narrative */}
      <div style={{
        padding: '16px', borderRadius: '12px', marginBottom: '20px',
        background: 'rgba(99, 102, 241, 0.04)',
        borderLeft: '3px solid var(--accent-primary)',
        fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.8',
      }}>
        {narrative}
      </div>

      {/* Key Findings */}
      <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-secondary)' }}>
        Key Findings
      </h4>
      {findings.map((f, i) => {
        const impact = impactColors[f.impact] || impactColors.low
        return (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            padding: '10px 14px', borderRadius: '10px', marginBottom: '8px',
            background: impact.bg, border: `1px solid ${impact.border}`,
          }}>
            <div style={{ flex: 1, fontSize: '13px', fontWeight: '500' }}>{f.finding}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                padding: '2px 8px', borderRadius: '4px', fontSize: '10px',
                fontWeight: '700', textTransform: 'uppercase',
                background: impact.bg, color: impact.color,
              }}>{f.impact}</span>
              <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-emerald)', fontFamily: "'JetBrains Mono', monospace" }}>
                {(f.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
