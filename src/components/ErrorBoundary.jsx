import React from 'react'

// Catches render-time errors so a single broken screen never white-screens the
// whole app. Shows a calm recovery UI instead.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Intentionally minimal: no PII, no stack traces shown to the user.
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('Render error:', error, info)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
          <div className="max-w-sm text-center">
            <h1 className="text-lg font-semibold text-foreground">Something went wrong</h1>
            <p className="text-sm text-muted-foreground mt-2">
              The screen ran into a problem. Your data is safe. Try reloading.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium rounded-xl bg-primary text-primary-foreground"
            >
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
