import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router'
import { Layout } from './components/Layout'
import { NotFoundPage } from './pages/NotFoundPage'
import { RunsPage } from './pages/RunsPage'

const RunPage = lazy(() => import('./pages/RunPage').then((module) => ({ default: module.RunPage })))
const ComparePage = lazy(() => import('./pages/ComparePage').then((module) => ({ default: module.ComparePage })))
const TestsPage = lazy(() => import('./pages/TestsPage').then((module) => ({ default: module.TestsPage })))
const TestFormPage = lazy(() => import('./pages/TestFormPage').then((module) => ({ default: module.TestFormPage })))

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="history" element={<HistoryRedirect />} />
        <Route path="runs/:runId" element={<RunPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="tests" element={<TestsPage />} />
        <Route path="tests/new" element={<TestFormPage />} />
        <Route path="tests/:testId" element={<TestFormPage />} />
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
