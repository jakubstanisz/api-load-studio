import type { ConnectionState } from '../hooks/useRunStream'

interface ConnectionNoticeProps {
  connection: ConnectionState
  onReconnect: () => void
}

export function ConnectionNotice({ connection, onReconnect }: ConnectionNoticeProps) {
  if (connection === 'reconnecting') {
    return (
      <p role="status" className="notice">
        Live updates were interrupted. Reconnecting… The test keeps running on the server.
      </p>
    )
  }
  if (connection === 'failed') {
    return (
      <div role="alert" className="notice">
        <p>Live updates are unavailable. Check that the backend is running, then reconnect.</p>
        <button type="button" className="btn btn-secondary mt-3" onClick={onReconnect}>
          Reconnect
        </button>
      </div>
    )
  }
  return null
}
