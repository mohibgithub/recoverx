import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useData'

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/members', icon: 'group', label: 'Members' },
  { to: '/sequences', icon: 'alt_route', label: 'Sequences' },
  { to: '/messages', icon: 'chat', label: 'Messages' },
  { to: '/reports', icon: 'assessment', label: 'Reports' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
]

export default function Sidebar() {
  const { signOut, profile } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const gymLabel = profile?.gym_name || 'My Gym'

  return (
    <aside className="fixed left-0 top-0 h-full w-64 z-40 bg-[#1C1B1B] flex flex-col py-8 px-4 shadow-[40px_0_60px_-10px_rgba(14,14,14,0.4)]">
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] flex items-center justify-center">
          <span
            className="material-symbols-outlined text-[#00210c]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            fitness_center
          </span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tighter text-[#00FF87] font-manrope">RecoverX</h1>
          <p className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant/60 font-medium truncate max-w-[120px]">
            {gymLabel}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {navItems.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              isActive
                ? 'flex items-center gap-3 px-4 py-3 rounded-lg text-[#00FF87] border-l-4 border-[#00FF87] bg-gradient-to-r from-[#00FF87]/10 to-transparent font-bold transition-all duration-300'
                : 'flex items-center gap-3 px-4 py-3 rounded-lg text-[#B9CBB9] hover:text-[#E5E2E1] hover:bg-[#2A2A2A] transition-all duration-300'
            }
          >
            <span className="material-symbols-outlined">{icon}</span>
            <span className="uppercase tracking-[0.05em] text-sm">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom — FIX: /profile now routes to real page */}
      <div className="pt-6 mt-6 border-t border-outline-variant/10 space-y-1">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            isActive
              ? 'flex items-center gap-3 px-4 py-3 rounded-lg text-[#00FF87] border-l-4 border-[#00FF87] bg-gradient-to-r from-[#00FF87]/10 to-transparent font-bold transition-all duration-300'
              : 'flex items-center gap-3 px-4 py-3 rounded-lg text-[#B9CBB9] hover:text-[#E5E2E1] hover:bg-[#2A2A2A] transition-all duration-300'
          }
        >
          <span className="material-symbols-outlined">account_circle</span>
          <span className="uppercase tracking-[0.05em] text-sm">Profile</span>
        </NavLink>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-error-container hover:bg-error-container/10 transition-all duration-300"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="uppercase tracking-[0.05em] text-sm">Logout</span>
        </button>
      </div>
    </aside>
  )
}
