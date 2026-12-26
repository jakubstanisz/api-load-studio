import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <section className="max-w-prose space-y-3">
      <h1>Page not found</h1>
      <p>
        Nothing exists at this address.{' '}
        <Link to="/history" className="link">
          See all runs
        </Link>
      </p>
    </section>
  )
}
