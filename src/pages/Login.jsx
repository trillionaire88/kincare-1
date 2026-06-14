import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Heart, Loader2 } from 'lucide-react'
import { api, isBackendConfigured } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { APP, copyrightLine } from '@/config/app'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'

  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const safeNext = next.startsWith('/') ? next : '/'

  const handleEmail = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        await api.auth.signUp(email, password)
        setInfo('Account created. If email confirmation is enabled, check your inbox, then sign in.')
        setMode('signin')
      } else {
        await api.auth.signInWithPassword(email, password)
        navigate(safeNext, { replace: true })
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please check your details and try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleOAuth = async (provider) => {
    setError('')
    try {
      await api.auth.signInWithOAuth(provider, `${window.location.origin}${safeNext}`)
    } catch (err) {
      setError(err?.message || `Could not start ${provider} sign-in.`)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-3">
            <Heart className="w-7 h-7 text-primary-foreground fill-current" />
          </div>
          <h1 className="text-2xl font-bold text-foreground font-merriweather">{APP.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">{APP.tagline}</p>
        </div>

        {!isBackendConfigured() && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Backend is not configured yet. Set <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to enable sign-in.
          </div>
        )}

        <div className="space-y-2 mb-4">
          <Button variant="outline" className="w-full" onClick={() => handleOAuth('google')} disabled={busy}>
            Continue with Google
          </Button>
          {/* Apple sign-in is required by App Store Guideline 4.8 when other social logins are offered. */}
          <Button variant="outline" className="w-full" onClick={() => handleOAuth('apple')} disabled={busy}>
            Continue with Apple
          </Button>
        </div>

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] text-muted-foreground uppercase tracking-wider">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          <div>
            <Label htmlFor="email" className="text-xs">Email</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password" className="text-xs">Password</Label>
            <Input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          {info && <p className="text-xs text-primary">{info}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Please wait…</> : mode === 'signup' ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground mt-4">
          {mode === 'signup' ? 'Already have an account?' : 'New to KinCare?'}{' '}
          <button
            type="button"
            className="text-primary underline"
            onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); setInfo(''); }}
          >
            {mode === 'signup' ? 'Sign in' : 'Create an account'}
          </button>
        </p>

        <p className="text-center text-[11px] text-muted-foreground mt-6">
          By continuing you agree to our{' '}
          <Link to="/legal/terms" className="underline">Terms</Link> and{' '}
          <Link to="/legal/privacy" className="underline">Privacy Policy</Link>.
        </p>
        <p className="text-center text-[10px] text-muted-foreground mt-3">{copyrightLine}</p>
      </div>
    </div>
  )
}
