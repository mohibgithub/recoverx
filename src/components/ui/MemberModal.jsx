import { useState, useEffect } from 'react'

const PLANS = ['Elite Performance', 'Pro-Athlete Suite', 'Daily Recovery', 'Basic Recovery', 'Yoga Therapy', 'Monthly']

export default function MemberModal({ isOpen, onClose, onSave, member = null }) {
  const [form, setForm] = useState({
    name: '', email: '', phone: '', plan: 'Monthly',
    due_date: '', due_amount: '', status: 'active'
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (member) {
      setForm({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        plan: member.plan || 'Monthly',
        due_date: member.due_date ? member.due_date.split('T')[0] : '',
        due_amount: member.due_amount || '',
        status: member.status || 'active',
      })
    } else {
      setForm({ name: '', email: '', phone: '', plan: 'Monthly', due_date: '', due_amount: '', status: 'active' })
    }
    setError('')
  }, [member, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.phone) { setError('Name and phone are required'); return }
    setSaving(true)
    const { error } = await onSave(form)
    setSaving(false)
    if (error) setError(error)
    else onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface-container-low rounded-2xl w-full max-w-lg p-8 border border-outline-variant/10 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-extrabold font-manrope">{member ? 'Edit Member' : 'Add New Member'}</h2>
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 bg-error-container/20 text-error rounded-xl text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Full Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rahul Sharma"
              className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
            />
          </div>

          {/* Phone + Email */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Phone *</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                placeholder="email@example.com"
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>
          </div>

          {/* Plan */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Membership Plan</label>
            <select
              value={form.plan}
              onChange={e => setForm(p => ({ ...p, plan: e.target.value }))}
              className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface"
            >
              {PLANS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Due Date + Amount */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Due Date</label>
              <input
                type="date"
                value={form.due_date}
                onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))}
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Amount Due (₹)</label>
              <input
                type="number"
                value={form.due_amount}
                onChange={e => setForm(p => ({ ...p, due_amount: e.target.value }))}
                placeholder="2500"
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40"
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">Status</label>
            <div className="flex gap-3">
              {['active', 'overdue', 'paid', 'new'].map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm(p => ({ ...p, status: s }))}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    form.status === s
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/20 hover:bg-surface-container'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 rounded-xl border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container transition-all font-medium text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] text-[#00210c] font-bold text-sm hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? 'Saving...' : member ? 'Update Member' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
