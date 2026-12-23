import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ComparePage } from './pages/ComparePage'
import { HistoryPage } from './pages/HistoryPage'
import { NewTestPage } from './pages/NewTestPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RunPage } from './pages/RunPage'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<NewTestPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="runs/:runId" element={<RunPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
