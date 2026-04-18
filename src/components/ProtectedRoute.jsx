import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useData'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#131313] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="material-symbols-outlined text-[#00210c]" style={{ fontVariationSettings: "'FILL' 1" }}>fitness_center</span>
          </div>
          <p className="text-on-surface-variant text-sm">Loading RecoverX...</p>
        </div>
      </div>
    )
  }

  return user ? children : <Navigate to="/login" replace />
}
