import { useState, useMemo, useRef } from 'react'
import TopBar from '../components/layout/TopBar'
import MemberModal from '../components/ui/MemberModal'
import { useMembers, getDaysOverdue, getInitials, logMessageSent } from '../hooks/useData'

const STATUS_STYLES = {
  overdue: 'bg-error-container/20 text-error-container',
  critical: 'bg-error-container/20 text-error-container',
  paid: 'bg-primary-container/20 text-primary-fixed-dim',
  active: 'bg-primary-container/20 text-primary-fixed-dim',
  new: 'bg-secondary-container/20 text-secondary-fixed-dim',
}

function getRowStatus(member) {
  if (member.status === 'paid') return 'paid'
  const days = getDaysOverdue(member.due_date)
  if (days >= 14) return 'critical'
  if (days > 0) return 'overdue'
  if (member.status === 'new') return 'new'
  return member.status || 'active'
}

export default function Members() {
  const { members, loading, addMember, updateMember, deleteMember, markPaid } = useMembers()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [menuOpen, setMenuOpen] = useState(null)
  const [page, setPage] = useState(1)
  const [importError, setImportError] = useState('')
  const csvInputRef = useRef(null)
  const PER_PAGE = 10

  const filtered = useMemo(() => {
    let list = members
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(m =>
        m.name?.toLowerCase().includes(q) ||
        m.phone?.includes(search) ||
        m.email?.toLowerCase().includes(q)
      )
    }
    if (filter !== 'all') list = list.filter(m => getRowStatus(m) === filter)
    return list
  }, [members, search, filter])

  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))

  const handleSave = async (form) => {
    if (editMember) return updateMember(editMember.id, form)
    return addMember(form)
  }

  // FIX: pass full member object so markPaid can insert payment_log correctly
  const handleMarkPaid = async (member) => {
    setMenuOpen(null)
    await markPaid(member)
  }

  const handleWhatsApp = (member) => {
    const days = getDaysOverdue(member.due_date)
    const text = encodeURIComponent(
      `Namaste ${member.name} ji! 🙏 Aapki gym membership payment ₹${member.due_amount} ${days} din se pending hai. Please renew karein aur apni membership active rakhein 💪`
    )
    const phone = member.phone?.replace(/\D/g, '')
    if (!phone) return
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank')
    logMessageSent(member.id, member.name, days)
    setMenuOpen(null)
  }

  // FIX 7: CSV import — skip blank rows, validate, avoid silent failures
  const handleImportCSV = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError('')

    if (!file.name.endsWith('.csv')) {
      setImportError('Please upload a .csv file')
      if (csvInputRef.current) csvInputRef.current.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = async (ev) => {
      const lines = ev.target.result.split('\n')
      // Skip header row(s) and blank lines
      const rows = lines.slice(1).filter(line => line.trim().length > 0)

      if (rows.length === 0) {
        setImportError('CSV file has no data rows')
        return
      }

      let imported = 0
      let skipped = 0

      for (const line of rows) {
        // Handle quoted CSV values
        const cols = line.split(',').map(s => s.replace(/^["']|["']$/g, '').trim())
        const [name, phone, email, plan, due_date, due_amount] = cols

        // Must have at minimum name + phone
        if (!name || !phone || name.length < 2 || phone.length < 8) {
          skipped++
          continue
        }

        // Validate due_amount is numeric if provided
        const amount = due_amount ? Number(due_amount) : 0
        if (due_amount && isNaN(amount)) { skipped++; continue }

        // Skip if looks like a header row accidentally included
        if (name.toLowerCase() === 'name') { skipped++; continue }

        const { error } = await addMember({
          name,
          phone,
          email: email || '',
          plan: plan || 'Monthly',
          due_date: due_date || '',
          due_amount: amount,
          status: 'active',
        })
        if (!error) imported++
        else skipped++
      }

      if (skipped > 0) {
        setImportError(`Imported ${imported} members. ${skipped} rows skipped (missing name/phone or invalid data).`)
      }
      if (csvInputRef.current) csvInputRef.current.value = ''
    }
    reader.readAsText(file)
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar onAddMember={() => { setEditMember(null); setShowModal(true) }} onSearch={setSearch} />

      <div className="p-10 flex-1">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-manrope font-extrabold text-primary mb-1">Members Directory</h2>
            <p className="text-on-surface-variant text-sm">
              Managing {members.length} active performance memberships
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="px-4 py-2 border border-outline-variant/30 rounded-xl text-sm font-medium hover:bg-surface-container transition-colors flex items-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-lg">upload_file</span>
              Import CSV
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleImportCSV}
              />
            </label>
          </div>
        </div>

        {/* CSV import feedback */}
        {importError && (
          <div className="mb-4 px-4 py-3 bg-secondary-container/10 text-secondary-fixed-dim rounded-xl text-sm flex items-center justify-between">
            <span>{importError}</span>
            <button onClick={() => setImportError('')} className="ml-4 text-on-surface-variant hover:text-on-surface">
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex items-center gap-3 mb-6">
          {['all', 'overdue', 'paid', 'new', 'critical'].map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(1) }}
              className={`px-6 py-2 font-bold text-sm rounded-full transition-all capitalize ${
                filter === f
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high border border-outline-variant/10'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-surface-container-low rounded-2xl overflow-hidden border border-outline-variant/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-lowest/50">
                {['Member', 'Phone', 'Plan', 'Due Date', 'Amount', 'Overdue', 'Status', 'Actions'].map(col => (
                  <th key={col} className="px-6 py-4 text-[10px] uppercase tracking-[0.05em] font-label text-on-surface-variant">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array(8).fill(0).map((_, j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 bg-surface-container-highest rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-5xl mb-3 block">group_off</span>
                    {search || filter !== 'all' ? 'No members match your filter.' : 'No members yet. Add your first member!'}
                  </td>
                </tr>
              ) : (
                paginated.map((member) => {
                  const days = getDaysOverdue(member.due_date)
                  const status = getRowStatus(member)
                  const isOverdue = status === 'overdue' || status === 'critical'
                  return (
                    <tr
                      key={member.id}
                      className={`hover:bg-surface-container-high/40 transition-colors ${
                        isOverdue ? 'border-l-4 border-error-container bg-error-container/5' : ''
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-surface-container-highest flex items-center justify-center font-bold text-primary-container text-xs">
                            {getInitials(member.name)}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-on-surface">{member.name}</div>
                            <div className="text-xs text-on-surface-variant">{member.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-on-surface-variant">{member.phone}</td>
                      <td className="px-6 py-4 text-sm font-medium">{member.plan}</td>
                      <td className="px-6 py-4 text-sm text-on-surface-variant">
                        {member.due_date
                          ? new Date(member.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold">
                        {member.due_amount ? `₹${Number(member.due_amount).toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-6 py-4">
                        {days > 0 ? (
                          <span className={`text-xs font-bold ${days >= 14 ? 'text-error' : 'text-secondary-fixed-dim'}`}>
                            {days} Days
                          </span>
                        ) : (
                          <span className="text-xs text-on-surface-variant">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[status] || STATUS_STYLES.active}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-6 py-4 relative">
                        <button
                          onClick={() => setMenuOpen(menuOpen === member.id ? null : member.id)}
                          className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors"
                        >
                          more_vert
                        </button>
                        {menuOpen === member.id && (
                          <div className="absolute right-6 top-12 z-20 bg-surface-container-high rounded-xl border border-outline-variant/20 shadow-xl overflow-hidden min-w-[160px]">
                            <button
                              onClick={() => handleWhatsApp(member)}
                              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-on-surface hover:bg-surface-container transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px] text-[#25D366]">chat</span>
                              Send WhatsApp
                            </button>
                            <button
                              onClick={() => { setEditMember(member); setShowModal(true); setMenuOpen(null) }}
                              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-on-surface hover:bg-surface-container transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                              Edit Member
                            </button>
                            <button
                              onClick={() => handleMarkPaid(member)}
                              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-primary-fixed-dim hover:bg-surface-container transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px]">check_circle</span>
                              Mark as Paid
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete ${member.name}? This cannot be undone.`)) {
                                  await deleteMember(member.id)
                                  setMenuOpen(null)
                                }
                              }}
                              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-error hover:bg-error-container/10 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="px-6 py-4 bg-surface-container-lowest/30 flex items-center justify-between border-t border-outline-variant/5">
            <span className="text-xs text-on-surface-variant">
              {filtered.length === 0
                ? 'No results'
                : `Showing ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, filtered.length)} of ${filtered.length} members`}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="material-symbols-outlined p-1 text-on-surface-variant disabled:opacity-30"
              >
                chevron_left
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`text-xs px-3 py-1 rounded-md ${
                    page === p ? 'bg-surface-container-high font-bold text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="material-symbols-outlined p-1 text-on-surface-variant disabled:opacity-30"
              >
                chevron_right
              </button>
            </div>
          </div>
        </div>
      </div>

      <MemberModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditMember(null) }}
        onSave={handleSave}
        member={editMember}
      />

      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}
    </div>
  )
}
