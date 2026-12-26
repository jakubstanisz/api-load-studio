import { Component, type ReactNode } from 'react'

interface PageErrorBoundaryState {
  hasFailed: boolean
}

export class PageErrorBoundary extends Component<{ children: ReactNode }, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = { hasFailed: false }

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasFailed: true }
  }

  render() {
    return this.state.hasFailed ? (
      <div role="alert" className="max-w-prose space-y-4">
        <h1>This page could not be shown</h1>
        <p>The application may have been updated or the connection was lost. Reload to try again.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
