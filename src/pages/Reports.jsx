import { useState, useEffect } from 'react'
import TopBar from '../components/layout/TopBar'
import { useMembers, getDaysOverdue } from '../hooks/useData'
import { supabase } from '../lib/supabase'

export default function Reports() {
  const { members } = useMembers()
  const [payments, setPayments] = useState([])

  useEffect(() => {
    supabase.from('payment_logs').select('*').then(({ data }) => setPayments(data || []))
  }, [])

  const now = new Date()
  const monthName = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })

  const overdue = members.filter(m => getDaysOverdue(m.due_date) > 0 && m.status !== 'paid')
  const paid = members.filter(m => m.status === 'paid')
  const totalOverdue = overdue.reduce((s, m) => s + Number(m.due_amount || 0), 0)
  const totalRecovered = payments.reduce((s, p) => s + Number(p.amount || 0), 0)
  const recoveryRate = members.length > 0 ? ((paid.length / members.length) * 100).toFixed(1) : 0
  const avgDays = overdue.length > 0 ? (overdue.reduce((s, m) => s + getDaysOverdue(m.due_date), 0) / overdue.length).toFixed(1) : 0

  const day1 = payments.filter(p => p.sequence_day <= 1).length
  const day7 = payments.filter(p => p.sequence_day > 1 && p.sequence_day <= 7).length
  const day14 = payments.filter(p => p.sequence_day > 7 && p.sequence_day <= 14).length
  const manual = payments.filter(p => p.sequence_day > 14).length
  const total = payments.length || 1

  const donutData = [
    { label: 'Recovered', value: paid.length, color: '#00e478' },
    { label: 'Pending', value: overdue.length, color: '#ffb59d' },
    { label: 'Critical', value: overdue.filter(m => getDaysOverdue(m.due_date) >= 14).length, color: '#ffb4ab' },
  ]
  const donutTotal = donutData.reduce((s, d) => s + d.value, 0) || 1

  // SVG donut
  let offset = 0
  const radius = 60, circumference = 2 * Math.PI * radius

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar />
      <div className="p-10 flex-1 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-manrope font-extrabold text-primary mb-1">{monthName} Recovery Report</h2>
            <p className="text-on-surface-variant text-sm">Full performance overview</p>
          </div>
          <button
            onClick={() => window.print()}
            className="px-5 py-2.5 border border-outline-variant/30 rounded-xl text-sm font-medium hover:bg-surface-container transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">picture_as_pdf</span>
            Export PDF
          </button>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Overdue', value: `₹${totalOverdue.toLocaleString('en-IN')}`, color: 'text-error' },
            { label: 'Total Recovered', value: `₹${totalRecovered.toLocaleString('en-IN')}`, color: 'text-primary-fixed-dim' },
            { label: 'Recovery Rate', value: `${recoveryRate}%`, color: 'text-primary-fixed-dim' },
            { label: 'Avg Days to Recover', value: `${avgDays} days`, color: 'text-secondary-fixed-dim' },
            { label: 'Messages Sent', value: payments.length, color: 'text-on-surface' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/5">
              <p className="text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-3">{label}</p>
              <p className={`text-2xl font-extrabold font-manrope ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Donut */}
          <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10 flex flex-col items-center">
            <h3 className="font-bold font-manrope text-lg mb-6 self-start">Member Status Breakdown</h3>
            <svg viewBox="0 0 160 160" className="w-48 h-48 -rotate-90">
              {donutData.map((d, i) => {
                const pct = d.value / donutTotal
                const dash = pct * circumference
                const el = (
                  <circle key={i} cx="80" cy="80" r={radius}
                    fill="transparent" stroke={d.color}
                    strokeWidth="20"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                  />
                )
                offset += dash
                return el
              })}
            </svg>
            <div className="flex gap-6 mt-4">
              {donutData.map(d => (
                <div key={d.label} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: d.color }}></span>
                  <span className="text-xs text-on-surface-variant">{d.label} ({d.value})</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recovery Sources */}
          <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <h3 className="font-bold font-manrope text-lg mb-6">Top Recovery Sources</h3>
            <div className="space-y-5">
              {[
                { label: 'Day 1 reminder', count: day1, pct: Math.round((day1 / total) * 100) },
                { label: 'Day 7 reminder', count: day7, pct: Math.round((day7 / total) * 100) },
                { label: 'Day 14 final', count: day14, pct: Math.round((day14 / total) * 100) },
                { label: 'Manual call', count: manual, pct: Math.round((manual / total) * 100) },
              ].map(({ label, pct }) => (
                <div key={label}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-on-surface-variant">{label}</span>
                    <span className="font-bold text-primary-fixed-dim">{pct}%</span>
                  </div>
                  <div className="h-2 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-primary-fixed-dim rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Members At Risk */}
        <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
          <h3 className="font-bold font-manrope text-lg mb-6">Critical Members (14+ days overdue)</h3>
          {overdue.filter(m => getDaysOverdue(m.due_date) >= 14).length === 0 ? (
            <p className="text-on-surface-variant text-sm">No critical members. Great job! 🎉</p>
          ) : (
            <div className="space-y-3">
              {overdue.filter(m => getDaysOverdue(m.due_date) >= 14).map(m => (
                <div key={m.id} className="flex items-center justify-between p-4 bg-error-container/5 border border-error-container/20 rounded-xl">
                  <div>
                    <p className="font-semibold text-sm">{m.name}</p>
                    <p className="text-xs text-on-surface-variant">{m.phone} · {m.plan}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-error">₹{Number(m.due_amount).toLocaleString('en-IN')}</p>
                    <p className="text-xs text-error/70">{getDaysOverdue(m.due_date)} days overdue</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
