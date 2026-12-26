import { useStartDemo } from '../hooks/useStartDemo'
import type { Run } from '../types/run'
import { StartRunError } from './StartRunError'

export function DemoIntroduction({ onStarted }: { onStarted: (run: Run) => void }) {
  const { startDemo, isPending, error } = useStartDemo(onStarted)

  return (
    <section className="panel space-y-4">
      <h2 className="text-2xl">Nothing has been measured yet</h2>
      <p className="max-w-prose">
        The demo sends requests from 20 virtual users to a built-in endpoint for 30 seconds. The charts here show how
        many requests it handles, how long they take and how many fail.
      </p>
      <button type="button" className="btn btn-primary" disabled={isPending} onClick={startDemo}>
        Run the demo
      </button>
      {error ? <StartRunError error={error} /> : null}
    </section>
  )
}
