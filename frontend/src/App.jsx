import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import Dashboard from './pages/Dashboard'
import NewAnalysis from './pages/NewAnalysis'
import AnalysisView from './pages/AnalysisView'
import ReportView from './pages/ReportView'
import Landing from './pages/Landing'
import Login from './pages/Login'
import useAnalysisStore from './store/analysisStore'

function App() {
  const isAuthenticated = useAnalysisStore((s) => s.isAuthenticated)

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/new" element={<NewAnalysis />} />
        <Route path="/analysis/:id" element={<AnalysisView />} />
        <Route path="/report/:id" element={<ReportView />} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
