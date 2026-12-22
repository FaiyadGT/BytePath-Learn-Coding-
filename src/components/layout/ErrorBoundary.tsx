import { Component, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/States'

/** Catches render errors and page chunks that fail to load (for example after a deploy). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center" role="alert">
        <EmptyState title="This page ran into a problem" action={<Button onClick={() => window.location.reload()}>Reload page</Button>}>
          Reloading usually fixes it. Code you’ve written is saved in this browser.
        </EmptyState>
      </div>
    )
  }
}
