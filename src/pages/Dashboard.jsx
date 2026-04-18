import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/layout/TopBar'
import MemberModal from '../components/ui/MemberModal'
import { useDashboard, useMembers, getInitials, logMessageSent } from '../hooks/useData'

function getSequenceDay(daysOverdue) {
  if (daysOverdue <= 1) return { label: 'Day 1', color: 'text-primary-fixed-dim' }
  if (daysOverdue <= 7) return { label: 'Day 7', color: 'text-secondary-fixed-dim' }
  return { label: 'Day 14', color: 'text-error' }
}

const CHART_DATA = [
  { month: 'JAN', rec: 60, due: 40 },
  { month: 'FEB', rec: 75, due: 25 },
  { month: 'MAR', rec: 55, due: 45 },
  { month: 'APR', rec: 85, due: 15 },
  { month: 'MAY', rec: 70, due: 30 },
  { month: 'JUN', rec: 92, due: 8, current: true },
]

export default function Dashboard() {
  const { stats, loading, refetch } = useDashboard()
  const { addMember } = useMembers()
  const [showModal, setShowModal] = useState(false)
  const navigate = useNavigate()

  const handleAddMember = async (form) => {
    const result = await addMember(form)
    if (!result.error) refetch()
    return result
  }

  const handleWhatsApp = (member) => {
    const phone = member.phone?.replace(/\D/g, '')
    if (!phone) return
    const text = encodeURIComponent(
      `Hi ${member.name}! 🏋️ Your gym membership payment of ₹${member.due_amount} is overdue by ${member.daysOverdue} days. Please renew to keep your membership active. 💪`
    )
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank')
    logMessageSent(member.id, member.name, member.daysOverdue)
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar onAddMember={() => setShowModal(true)} />

      <div className="p-10 space-y-10 flex-1">

        {/* ── KPI Row ─────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

          {/* Total Overdue */}
          <div className="bg-surface-container-low rounded-xl p-6 relative overflow-hidden group hover:bg-surface-container transition-colors duration-300">
            <div className="absolute top-0 right-0 w-32 h-32 bg-error-container/5 rounded-full -mr-16 -mt-16 group-hover:bg-error-container/10 transition-colors" />
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant font-bold">Total Overdue</span>
              <span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>
                priority_high
              </span>
            </div>
            <h3 className="text-3xl font-extrabold font-manrope text-error">
              {loading ? '...' : `₹${stats.totalOverdue.toLocaleString('en-IN')}`}
            </h3>
            <div className="mt-4 flex items-center text-[11px] text-on-surface-variant">
              <span className="text-error font-bold flex items-center mr-1">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                {stats.membersPending}
              </span>
              members pending
            </div>
          </div>

          {/* Recovered */}
          <div className="bg-surface-container-low rounded-xl p-6 relative overflow-hidden group hover:bg-surface-container transition-colors duration-300">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-container/5 rounded-full -mr-16 -mt-16 group-hover:bg-primary-container/10 transition-colors" />
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant font-bold">Recovered</span>
              <span className="material-symbols-outlined text-primary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                verified
              </span>
            </div>
            <h3 className="text-3xl font-extrabold font-manrope text-primary-fixed-dim">
              {loading ? '...' : `₹${stats.recoveredThisMonth.toLocaleString('en-IN')}`}
            </h3>
            <div className="mt-4 flex items-center text-[11px] text-on-surface-variant">
              <span className="text-primary-fixed-dim font-bold flex items-center mr-1">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
              </span>
              this month
            </div>
          </div>

          {/* Members Pending */}
          <div className="bg-surface-container-low rounded-xl p-6 relative overflow-hidden group hover:bg-surface-container transition-colors duration-300">
            <div className="absolute top-0 right-0 w-32 h-32 bg-secondary-container/5 rounded-full -mr-16 -mt-16 group-hover:bg-secondary-container/10 transition-colors" />
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant font-bold">Members Pending</span>
              <span className="material-symbols-outlined text-secondary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                pending_actions
              </span>
            </div>
            <h3 className="text-3xl font-extrabold font-manrope text-on-secondary-container">
              {loading ? '...' : stats.membersPending}
            </h3>
            <div className="mt-4 text-[11px] text-on-surface-variant">need follow-up today</div>
          </div>

          {/* Recovery Rate */}
          <div className="bg-surface-container-low rounded-xl p-6 flex items-center justify-between group hover:bg-surface-container transition-colors duration-300">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant font-bold">Recovery Rate</span>
              <h3 className="text-3xl font-extrabold font-manrope text-primary-fixed-dim">
                {loading ? '...' : `${stats.recoveryRate}%`}
              </h3>
              <p className="text-[11px] text-on-surface-variant font-medium">Optimal Performance</p>
            </div>
            <div className="relative w-16 h-16">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="28" fill="transparent" stroke="currentColor" strokeWidth="6" className="text-surface-container-highest" />
                <circle
                  cx="32" cy="32" r="28" fill="transparent"
                  stroke="currentColor" strokeWidth="6"
                  strokeDasharray="175"
                  strokeDashoffset={175 - (175 * (stats.recoveryRate || 0) / 100)}
                  className="text-primary-fixed-dim"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px] text-primary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                  analytics
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Middle Row ───────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Bar Chart */}
          <div className="lg:col-span-2 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex justify-between items-center mb-10">
              <div>
                <h2 className="text-xl font-bold font-manrope">Monthly Recovery vs Overdue</h2>
                <p className="text-sm text-on-surface-variant">Performance metrics over last 6 months</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-primary-fixed-dim" />
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant">Recovered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-error" />
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant">Overdue</span>
                </div>
              </div>
            </div>

            {/* FIX: single style attr per element — no duplicate */}
            <div className="flex items-end justify-between h-64 gap-2">
              {CHART_DATA.map(({ month, rec, due, current }) => (
                <div key={month} className="flex flex-col items-center flex-1 group">
                  <div className="w-full flex justify-center items-end gap-1.5 h-full relative">
                    <div
                      className="w-3 rounded-t-sm"
                      style={{
                        height: `${rec}%`,
                        background: '#00e478',
                        boxShadow: current ? '0 -8px 15px rgba(0,255,135,0.2)' : 'none',
                      }}
                    />
                    <div
                      className="w-3 bg-error/40 rounded-t-sm"
                      style={{ height: `${due}%` }}
                    />
                    {current && (
                      <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-surface-bright px-2 py-1 rounded text-[10px] font-bold border border-outline-variant/30 whitespace-nowrap">
                        Current
                      </div>
                    )}
                  </div>
                  <span className="mt-4 text-[11px] text-on-surface-variant font-medium">{month}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Today's Actions */}
          <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-xl font-bold font-manrope">Today's Actions</h2>
                <p className="text-sm text-on-surface-variant">Prioritized follow-ups</p>
              </div>
              <span className="bg-primary-container/10 text-primary-fixed-dim text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                {stats.todaysActions.length} Tasks
              </span>
            </div>

            <div className="space-y-4">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-surface-container-highest" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-surface-container-highest rounded w-3/4" />
                      <div className="h-2 bg-surface-container-highest rounded w-1/2" />
                    </div>
                  </div>
                ))
              ) : stats.todaysActions.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-4xl mb-2 block text-primary-fixed-dim">check_circle</span>
                  All caught up! No pending actions.
                </div>
              ) : (
                stats.todaysActions.map((member) => {
                  const seq = getSequenceDay(member.daysOverdue)
                  const isCritical = member.daysOverdue >= 14
                  return (
                    <div key={member.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-surface-container transition-all group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center font-bold text-on-surface-variant text-sm">
                          {getInitials(member.name)}
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold">{member.name}</h4>
                          <p className="text-[11px] text-on-surface-variant">
                            ₹{Number(member.due_amount || 0).toLocaleString('en-IN')} •{' '}
                            <span className={seq.color}>{seq.label}</span>
                          </p>
                        </div>
                      </div>
                      {isCritical ? (
                        <button
                          onClick={() => navigate('/messages')}
                          className="px-3 py-2 rounded-xl bg-error/20 text-error text-[10px] font-extrabold uppercase hover:bg-error hover:text-white transition-all scale-90 group-hover:scale-100"
                        >
                          Call Now
                        </button>
                      ) : (
                        <button
                          onClick={() => handleWhatsApp(member)}
                          className="w-10 h-10 rounded-xl bg-[#25D366]/20 text-[#25D366] flex items-center justify-center hover:bg-[#25D366] hover:text-white transition-all scale-90 group-hover:scale-100"
                        >
                          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>chat</span>
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* ── Recent Activity ──────────────────────────────────────────────────── */}
        <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold font-manrope">Recent Activity</h2>
            <button className="text-sm font-bold text-primary-fixed-dim hover:underline" onClick={() => navigate('/reports')}>
              View Full Logs
            </button>
          </div>

          <div className="space-y-6">
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="flex gap-4 animate-pulse">
                  <div className="w-1.5 h-1.5 rounded-full bg-surface-container-highest mt-1.5" />
                  <div className="flex-1 space-y-2 pb-4">
                    <div className="h-3 bg-surface-container-highest rounded w-3/4" />
                    <div className="h-2 bg-surface-container-highest rounded w-1/3" />
                  </div>
                </div>
              ))
            ) : stats.recentActivity.length === 0 ? (
              <p className="text-sm text-on-surface-variant text-center py-4">
                No activity yet. Mark a member as paid to see logs here.
              </p>
            ) : (
              stats.recentActivity.map((log, idx, arr) => {
                const dotColor =
                  log.type === 'payment' ? 'bg-primary-fixed-dim' :
                  log.type === 'failed' ? 'bg-error' :
                  log.type === 'message' ? 'bg-secondary-container' :
                  'bg-primary-fixed-dim'

                const timeStr = log.created_at
                  ? new Date(log.created_at).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })
                  : ''

                return (
                  <div key={log.id} className="flex gap-4 group">
                    <div className="flex flex-col items-center">
                      <div className={`w-1.5 h-1.5 rounded-full ${dotColor} group-hover:scale-150 transition-transform`} />
                      {idx < arr.length - 1 && <div className="w-px h-12 bg-outline-variant/20 mt-1" />}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="text-sm">
                        <span className="font-bold">{log.message}</span>
                      </p>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-[11px] text-on-surface-variant">{timeStr}</span>
                        {log.amount > 0 && (
                          <span className="text-[11px] bg-primary-container/10 text-primary-fixed-dim px-2 rounded-full">
                            +₹{Number(log.amount).toLocaleString('en-IN')}
                          </span>
                        )}
                        {log.note && (
                          <span className={`text-[11px] italic ${log.type === 'failed' ? 'text-error' : 'text-on-surface-variant'}`}>
                            {log.note}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

      </div>

      <MemberModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleAddMember}
      />
    </div>
  )
}
