import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { ErrorMessage } from './ErrorMessage'

const CONFLICT = 409

export function StartRunError({ error }: { error: Error }) {
  const isLimitReached = error instanceof ApiError && error.status === CONFLICT
  return (
    <ErrorMessage error={error}>
      {isLimitReached ? (
        <Link to="/?status=RUNNING" className="link">
          Show the active run
        </Link>
      ) : null}
    </ErrorMessage>
  )
}
