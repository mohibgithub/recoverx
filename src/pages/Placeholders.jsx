import TopBar from '../components/layout/TopBar'

export function Sequences() {
  return (
    <div className="flex flex-col min-h-screen">
      <TopBar />
      <div className="p-10 flex-1 flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-primary-fixed-dim mb-4 block" style={{ fontVariationSettings: "'FILL' 1" }}>alt_route</span>
          <h2 className="text-2xl font-extrabold font-manrope mb-2">Recovery Sequences</h2>
          <p className="text-on-surface-variant text-sm">Automated Day 1 → Day 7 → Day 14 sequences.<br/>Coming in v2 — will auto-send messages without manual intervention.</p>
        </div>
      </div>
    </div>
  )
}

export function Settings() {
  return (
    <div className="flex flex-col min-h-screen">
      <TopBar />
      <div className="p-10 flex-1 flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant mb-4 block">settings</span>
          <h2 className="text-2xl font-extrabold font-manrope mb-2">Settings</h2>
          <p className="text-on-surface-variant text-sm">Gym profile, WhatsApp configuration, billing settings.<br/>Coming soon.</p>
        </div>
      </div>
    </div>
  )
}
