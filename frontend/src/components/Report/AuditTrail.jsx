export default function AuditTrail({ results = [] }) {
  const testLabels = {
    placebo_test: { label: 'Placebo Test', desc: 'Treatment replaced with random noise', icon: '🧪' },
    subset_validation: { label: 'Subset Validation', desc: 'Data chunks removed to test stability', icon: '📐' },
    random_common_cause: { label: 'Random Common Cause', desc: 'Random confounder added to model', icon: '🎲' },
    data_subset_refuter: { label: 'Data Subset Refuter', desc: 'Random subset removal validation', icon: '✂️' },
    bootstrap_refuter: { label: 'Bootstrap Test', desc: 'Resampled data 100 times', icon: '🔄' },
  }

  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '16px' }}>
        🔍 Refutation Audit Trail
      </h3>
      <div>
        {results.map((r, i) => {
          const info = testLabels[r.test] || { label: r.test, desc: '', icon: '🔬' }
          const passed = r.result === 'passed'
          return (
            <div key={i} className="animate-slide-in" style={{
              padding: '14px 16px', borderRadius: '12px', marginBottom: '10px',
              background: passed ? 'rgba(16, 185, 129, 0.05)' : 'rgba(244, 63, 94, 0.05)',
              border: `1px solid ${passed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)'}`,
              animationDelay: `${i * 0.15}s`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '16px' }}>{info.icon}</span>
                  <span style={{ fontSize: '13px', fontWeight: '700' }}>{info.label}</span>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700',
                  background: passed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                  color: passed ? '#10b981' : '#f43f5e',
                }}>
                  {passed ? '✓ PASSED' : '✗ FAILED'}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>{info.desc}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: "'JetBrains Mono', monospace" }}>
                p-value: {r.p_value?.toFixed(4) || 'N/A'}
              </div>
            </div>
          )
        })}
      </div>
      <div style={{
        marginTop: '16px', padding: '12px', borderRadius: '10px',
        background: 'rgba(99, 102, 241, 0.06)', border: '1px solid rgba(99, 102, 241, 0.1)',
        fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center',
      }}>
        {results.every((r) => r.result === 'passed')
          ? '✅ All refutation tests passed. Findings are statistically robust.'
          : '⚠️ Some tests did not pass. Review methodology and data quality.'}
      </div>
    </div>
  )
}
