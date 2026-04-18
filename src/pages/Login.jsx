import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useData'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [gymName, setGymName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')

    if (mode === 'signup' && !gymName.trim()) {
      setError('Please enter your gym name')
      return
    }

    setLoading(true)

    if (mode === 'login') {
      const { error } = await signIn(email, password)
      if (error) setError(error.message)
      else navigate('/dashboard')
    } else {
      // FIX: pass gymName into signUp so it gets saved to gym_profiles
      const { error } = await signUp(email, password, gymName)
      if (error) setError(error.message)
      else setSuccess('Account created! Check your email to confirm, then login.')
    }
    setLoading(false)
  }

  const switchMode = () => {
    setMode(m => m === 'login' ? 'signup' : 'login')
    setError(''); setSuccess('')
    setGymName('')
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-3 justify-center mb-10">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] flex items-center justify-center">
            <span
              className="material-symbols-outlined text-[#00210c] text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              fitness_center
            </span>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-[#00FF87] font-manrope">RecoverX</h1>
            <p className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant">Payment Recovery</p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/10">
          <h2 className="text-xl font-extrabold font-manrope mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-on-surface-variant mb-8">
            {mode === 'login' ? 'Login to manage your gym recoveries' : 'Start recovering revenue today'}
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 bg-error-container/20 text-error rounded-xl text-sm">{error}</div>
          )}
          {success && (
            <div className="mb-4 px-4 py-3 bg-primary-container/10 text-primary-fixed-dim rounded-xl text-sm">{success}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'signup' && (
              <div>
                <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">
                  Gym Name *
                </label>
                <input
                  type="text"
                  value={gymName}
                  onChange={e => setGymName(e.target.value)}
                  placeholder="FitZone Jaipur"
                  className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="owner@fitzone.com"
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                minLength={6}
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] text-[#00210c] font-bold hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          <p className="text-sm text-center text-on-surface-variant mt-6">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={switchMode} className="text-primary-fixed-dim font-bold hover:underline">
              {mode === 'login' ? 'Sign up free' : 'Login'}
            </button>
          </p>
        </div>

        <p className="text-center text-[11px] text-on-surface-variant/40 mt-6">
          7-day free trial · No credit card required
        </p>
      </div>
    </div>
  )
}
