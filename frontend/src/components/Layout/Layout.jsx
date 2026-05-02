import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

export default function Layout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginLeft: '260px' }}>
        <Header />
        <main style={{ flex: 1, padding: '24px 32px', overflow: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
