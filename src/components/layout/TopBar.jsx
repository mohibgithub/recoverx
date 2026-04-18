import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function TopBar({ onAddMember, onSearch }) {
  const [query, setQuery] = useState('')

  const handleSearch = (e) => {
    setQuery(e.target.value)
    onSearch?.(e.target.value)
  }

  return (
    <header className="sticky top-0 right-0 w-full z-30 bg-[#131313]/60 backdrop-blur-xl flex justify-between items-center h-20 px-10">
      {/* Search */}
      <div className="flex items-center bg-surface-container-lowest rounded-full px-6 py-2.5 w-96 group focus-within:ring-1 ring-primary-fixed-dim/30 transition-all">
        <span className="material-symbols-outlined text-on-surface-variant mr-3">search</span>
        <input
          type="text"
          value={query}
          onChange={handleSearch}
          className="bg-transparent border-none focus:ring-0 text-sm text-on-surface placeholder:text-on-surface-variant/40 w-full"
          placeholder="Search members or recovery tasks..."
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 border-r border-outline-variant/20 pr-6">
          <button className="relative text-on-surface-variant hover:text-[#00FF87] transition-colors">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-0 right-0 w-2 h-2 bg-secondary-container rounded-full"></span>
          </button>
          <button className="text-on-surface-variant hover:text-[#00FF87] transition-colors">
            <span className="material-symbols-outlined">help_outline</span>
          </button>
        </div>

        <button
          onClick={onAddMember}
          className="flex items-center gap-2 bg-gradient-to-br from-[#00E478] to-[#00FF87] text-[#00210c] px-5 py-2.5 rounded-xl font-bold hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-primary-container/20"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
          <span>Add Member</span>
        </button>
      </div>
    </header>
  )
}
