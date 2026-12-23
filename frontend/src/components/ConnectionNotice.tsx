import type { ConnectionState } from '../hooks/useRunStream'

interface ConnectionNoticeProps {
  connection: ConnectionState
  onReconnect: () => void
}

export function ConnectionNotice({ connection, onReconnect }: ConnectionNoticeProps) {
  if (connection === 'reconnecting') {
    return (
      <p role="status" className="rounded-md border border-warning/50 bg-warning/10 px-4 py-3 text-sm">
        Live updates were interrupted. Reconnecting… The test keeps running on the server.
      </p>
    )
  }
  if (connection === 'failed') {
    return (
      <div role="alert" className="rounded-md border border-critical/50 bg-critical/10 px-4 py-3 text-sm">
        <p>Live updates are unavailable. Check that the backend is running, then reconnect.</p>
        <button type="button" className="btn btn-secondary mt-3" onClick={onReconnect}>
          Reconnect
        </button>
      </div>
    )
  }
  return null
}
