import { useState } from 'react'
import TopBar from '../components/layout/TopBar'
import { useAuth } from '../hooks/useData'
import { supabase } from '../lib/supabase'

export default function Profile() {
  const { user, profile } = useAuth()
  const [gymName, setGymName] = useState(profile?.gym_name || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    await supabase
      .from('gym_profiles')
      .upsert({ id: user.id, gym_name: gymName, email: user.email, updated_at: new Date().toISOString() })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar />
      <div className="p-10 flex-1 max-w-2xl">
        <div className="mb-8">
          <h2 className="text-3xl font-manrope font-extrabold text-primary mb-1">Gym Profile</h2>
          <p className="text-on-surface-variant text-sm">Manage your gym details and account settings</p>
        </div>

        <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10 space-y-6">
          {/* Account info */}
          <div className="flex items-center gap-4 pb-6 border-b border-outline-variant/10">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[#00210c] text-2xl"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                fitness_center
              </span>
            </div>
            <div>
              <p className="font-bold text-on-surface">{profile?.gym_name || 'My Gym'}</p>
              <p className="text-sm text-on-surface-variant">{user?.email}</p>
              <p className="text-xs text-on-surface-variant/60 mt-1">
                Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '—'}
              </p>
            </div>
          </div>

          {/* Edit form */}
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">
                Gym Name
              </label>
              <input
                type="text"
                value={gymName}
                onChange={e => setGymName(e.target.value)}
                placeholder="FitZone Jaipur"
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">
                Email (read-only)
              </label>
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm text-on-surface-variant cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] text-[#00210c] font-bold hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
