import { NavLink, useNavigate } from 'react-router-dom'
import useAnalysisStore from '../../store/analysisStore'

const navItems = [
  { path: '/', icon: '◈', label: 'Dashboard' },
  { path: '/new', icon: '⬡', label: 'New Analysis' },
]

export default function Sidebar() {
  const { user, logout } = useAnalysisStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside style={{
      position: 'fixed', top: 0, left: 0, width: '260px', height: '100vh',
      background: 'rgba(17, 24, 39, 0.85)', backdropFilter: 'blur(20px)',
      borderRight: '1px solid var(--border-color)', display: 'flex',
      flexDirection: 'column', zIndex: 50, padding: '0',
    }}>
      {/* Logo */}
      <div style={{
        padding: '24px 20px', borderBottom: '1px solid var(--border-color)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '12px',
            background: 'var(--gradient-primary)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '18px', fontWeight: '800', color: 'white',
            boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
          }}>N</div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase' }}>Project<span style={{ fontWeight: '300', color: '#9ca3af', marginLeft: '6px' }}>Nexus</span></div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '500' }}>v2.0 · Scientific Engine</div>
          </div>
        </div>
        <div style={{ fontSize: '10px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px', fontFamily: 'monospace', marginTop: '12px', paddingLeft: '2px' }}>
          A Project by <span style={{ color: 'white', fontWeight: '500' }}>Aritra Majumdar</span>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '16px 12px' }}>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px', padding: '8px 12px', marginBottom: '4px' }}>
          Main Menu
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '10px 14px', borderRadius: '10px', marginBottom: '4px',
              textDecoration: 'none', fontSize: '14px', fontWeight: '500',
              transition: 'all 0.2s',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isActive ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
              borderLeft: isActive ? '3px solid var(--accent-primary)' : '3px solid transparent',
            })}
          >
            <span style={{ fontSize: '18px' }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px', padding: '8px 12px', marginTop: '20px', marginBottom: '4px' }}>
          System
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '8px 14px', borderRadius: '8px', fontSize: '12px',
          background: 'rgba(16, 185, 129, 0.08)', color: '#10b981',
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', animation: 'pulse-glow 2s infinite' }}></span>
          All Systems Operational
        </div>
      </nav>

      {/* User */}
      <div style={{
        padding: '16px 16px', borderTop: '1px solid var(--border-color)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'var(--gradient-primary)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', fontWeight: '700', color: 'white',
          }}>{(user?.display_name || 'U')[0].toUpperCase()}</div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: '600' }}>{user?.display_name || 'User'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{user?.role || 'analyst'}</div>
          </div>
        </div>
        <button onClick={handleLogout} style={{
          background: 'none', border: 'none', color: 'var(--text-muted)',
          cursor: 'pointer', fontSize: '16px', padding: '4px',
        }} title="Logout">⏻</button>
      </div>
    </aside>
  )
}
