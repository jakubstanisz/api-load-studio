import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DemoIntroduction } from '../components/DemoIntroduction'
import { ErrorMessage } from '../components/ErrorMessage'
import { RunReport } from '../components/RunReport'
import { SavedTests } from '../components/SavedTests'
import { TestEditor } from '../components/TestEditor'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useRun, useRuns } from '../hooks/useRuns'
import type { LoadTest } from '../types/loadTest'

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const latest = useRuns({ page: 0 }, 1)
  const [editor, setEditor] = useState<{ key: number; loadTest?: LoadTest }>({ key: 0 })
  const page = useRef<HTMLDivElement>(null)
  const result = useRef<HTMLDivElement>(null)
  const runId = searchParams.get('run') ?? latest.data?.items[0]?.id
  useDocumentTitle('New test')

  const openEditor = (loadTest?: LoadTest) => {
    setEditor(({ key }) => ({ key: key + 1, loadTest }))
    page.current?.scrollIntoView({ block: 'nearest' })
  }

  const showStartedRun = () => {
    setSearchParams({}, { replace: true })
    const top = result.current?.getBoundingClientRect().top ?? 0
    if (top < 0 || top > window.innerHeight / 2) {
      result.current?.scrollIntoView({ block: 'start' })
    }
  }

  return (
    <div
      ref={page}
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[23rem_minmax(0,1fr)]"
    >
      <div className="space-y-4 max-lg:contents">
        <TestEditor
          key={editor.key}
          loadTest={editor.loadTest}
          onSaved={(loadTest) => setEditor(({ key }) => ({ key, loadTest }))}
          onReset={() => openEditor()}
          onStarted={showStartedRun}
        />
        <div className="max-lg:order-last">
          <SavedTests
            onEdit={openEditor}
            onDeleted={(loadTestId) => loadTestId === editor.loadTest?.id && openEditor()}
            onStarted={showStartedRun}
          />
        </div>
      </div>
      <div ref={result} className="min-w-0 scroll-mt-4">
        {runId ? <ShownRun key={runId} runId={runId} /> : null}
        {!runId && latest.isPending ? <p className="text-muted">Loading the latest run…</p> : null}
        {!runId && latest.isError ? (
          <ErrorMessage error={latest.error} onRetry={() => void latest.refetch()} />
        ) : null}
        {!runId && latest.isSuccess ? <DemoIntroduction onStarted={showStartedRun} /> : null}
      </div>
    </div>
  )
}

function ShownRun({ runId }: { runId: string }) {
  const saved = useRun(runId)

  if (saved.data) {
    return (
      <RunReport
        saved={saved.data}
        headingLevel="h2"
        finishedActions={
          <Link to={`/runs/${runId}`} className="btn btn-secondary">
            Open details
          </Link>
        }
      />
    )
  }
  if (saved.isError) {
    return (
      <div className="space-y-4">
        <ErrorMessage error={saved.error} onRetry={() => void saved.refetch()} />
        <p>
          <Link to="/" className="link">
            Show the latest run
          </Link>
        </p>
      </div>
    )
  }
  return <p className="text-muted">Loading the run…</p>
}
