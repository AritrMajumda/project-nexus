import { useLocation } from 'react-router-dom'

const pageTitles = {
  '/': 'Dashboard',
  '/new': 'New Analysis',
}

export default function Header() {
  const location = useLocation()
  const title = pageTitles[location.pathname] || 
    (location.pathname.startsWith('/analysis/') ? 'Analysis Pipeline' :
     location.pathname.startsWith('/report/') ? 'Analysis Report' : 'Project Nexus')

  return (
    <header style={{
      padding: '16px 32px', borderBottom: '1px solid var(--border-color)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'rgba(10, 14, 26, 0.8)', backdropFilter: 'blur(10px)',
    }}>
      <div>
        <h1 style={{ fontSize: '20px', fontWeight: '700', letterSpacing: '-0.5px' }}>{title}</h1>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
          Autonomous Data Science Platform
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Connection Status */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '6px 14px', borderRadius: '20px', fontSize: '12px',
          background: 'rgba(99, 102, 241, 0.08)', color: 'var(--accent-primary)',
          border: '1px solid rgba(99, 102, 241, 0.15)',
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-primary)' }}></span>
          Connected
        </div>
        {/* Time */}
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
          {new Date().toLocaleTimeString()}
        </div>
      </div>
    </header>
  )
}
