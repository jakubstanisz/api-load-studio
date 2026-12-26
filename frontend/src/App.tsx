import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router'
import { Layout } from './components/Layout'
import { NotFoundPage } from './pages/NotFoundPage'
import { RunsPage } from './pages/RunsPage'

const RunPage = lazy(() => import('./pages/RunPage').then((module) => ({ default: module.RunPage })))
const ComparePage = lazy(() => import('./pages/ComparePage').then((module) => ({ default: module.ComparePage })))
const NewTestPage = lazy(() => import('./pages/NewTestPage').then((module) => ({ default: module.NewTestPage })))

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="history" element={<HistoryRedirect />} />
        <Route path="runs/:runId" element={<RunPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="tests/new" element={<NewTestPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

function Home() {
  const [searchParams] = useSearchParams()
  const sharedRunId = searchParams.get('run')
  return sharedRunId ? <Navigate to={`/runs/${sharedRunId}`} replace /> : <RunsPage />
}

function HistoryRedirect() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: '/', search }} replace />
}
