import { Link } from 'react-router'
import { useStartDemo } from '../hooks/useStartDemo'
import { StartRunError } from './StartRunError'

export function DemoIntroduction({ title }: { title: string }) {
  const { startDemo, isPending, error } = useStartDemo()

  return (
    <section className="max-w-prose space-y-4">
      <h2 className="text-2xl">{title}</h2>
      <p>
        The demo sends requests from 20 virtual users to a built-in endpoint for 30 seconds. You will see how many
        requests it handles, how long they take and how many fail.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={isPending} onClick={startDemo}>
          Run the demo
        </button>
        <Link to="/tests/new" className="btn btn-secondary">
          Test your own API
        </Link>
      </div>
      {error ? <StartRunError error={error} /> : null}
    </section>
  )
}
