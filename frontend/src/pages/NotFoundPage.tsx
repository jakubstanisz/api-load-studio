import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <section className="max-w-prose">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">Check the address, or start from the test form.</p>
      <Link to="/" className="btn btn-primary mt-4">
        Go to New test
      </Link>
    </section>
  )
}
