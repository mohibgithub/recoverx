import { useState } from 'react'
import TopBar from '../components/layout/TopBar'
import { useMembers, getDaysOverdue, logMessageSent } from '../hooks/useData'
import { generateRecoveryMessage } from '../lib/claude'

export default function Messages() {
  const { members } = useMembers()
  const [selectedId, setSelectedId] = useState('')
  const [tone, setTone] = useState('friendly')
  const [language, setLanguage] = useState('hinglish')
  const [message, setMessage] = useState('')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [messageSource, setMessageSource] = useState(null) // 'ai' | 'template'

  const overdueMembers = members.filter(m =>
    m.status !== 'paid' && getDaysOverdue(m.due_date) > 0
  )

  const selected = members.find(m => m.id === selectedId)
  const daysOverdue = selected ? getDaysOverdue(selected.due_date) : 0

  const sequenceStatus = [
    { day: 'Day 1', done: daysOverdue >= 1 },
    { day: 'Day 7', done: daysOverdue >= 7 },
    { day: 'Day 14', done: daysOverdue >= 14 },
  ]

  const handleGenerate = async () => {
    if (!selected) { setError('Please select a member'); return }
    setError('')
    setGenerating(true)
    setSent(false)
    setMessageSource(null)

    const { message: msg, error: err, source } = await generateRecoveryMessage({
      memberName: selected.name,
      amount: selected.due_amount,
      daysOverdue,
      tone,
      language,
    })

    setGenerating(false)
    if (err) {
      setError(err)
    } else {
      setMessage(msg)
      setMessageSource(source)
    }
  }

  // FIX: logMessageSent uses shared helper that includes gym_id + member_id
  const handleSendWhatsApp = async () => {
    if (!selected || !message) return
    const phone = selected.phone?.replace(/\D/g, '')
    if (!phone) return
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
    setSent(true)
    await logMessageSent(selected.id, selected.name, daysOverdue)
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar />
      <div className="p-10 flex-1">
        <div className="mb-8">
          <h2 className="text-3xl font-manrope font-extrabold text-primary mb-1">AI Message Generator</h2>
          <p className="text-on-surface-variant text-sm">Generate personalized recovery messages with AI</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Panel: Generate */}
          <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10 space-y-6">
            <h3 className="font-bold font-manrope text-lg">Generate Message</h3>

            {/* Member Selector */}
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-2">
                Select Member
              </label>
              <select
                value={selectedId}
                onChange={e => { setSelectedId(e.target.value); setMessage(''); setSent(false); setMessageSource(null) }}
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface"
              >
                <option value="">-- Choose overdue member --</option>
                {overdueMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} — ₹{m.due_amount} ({getDaysOverdue(m.due_date)} days overdue)
                  </option>
                ))}
              </select>
              {overdueMembers.length === 0 && (
                <p className="text-xs text-on-surface-variant mt-2">No overdue members found.</p>
              )}
              {selected && (
                <div className="mt-3 px-4 py-3 bg-surface-container rounded-xl flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary-fixed-dim">person</span>
                  <div>
                    <p className="text-sm font-semibold">{selected.name}</p>
                    <p className="text-xs text-on-surface-variant">
                      ₹{selected.due_amount?.toLocaleString('en-IN')} overdue · {daysOverdue} days · {selected.phone}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Tone */}
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-3">Tone</label>
              <div className="flex gap-2">
                {['friendly', 'firm', 'final'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`flex-1 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                      tone === t
                        ? t === 'final'
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/20 hover:bg-surface-container'
                    }`}
                  >
                    {t === 'final' ? '⚠ Final' : t}
                  </button>
                ))}
              </div>
            </div>

            {/* Language */}
            <div>
              <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-3">Language</label>
              <div className="flex gap-2">
                {['hinglish', 'hindi', 'english'].map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLanguage(l)}
                    className={`flex-1 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all capitalize ${
                      language === l
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/20 hover:bg-surface-container'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-sm text-error bg-error-container/10 px-4 py-3 rounded-xl">{error}</p>
            )}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={generating || !selectedId}
              className="w-full py-3 rounded-xl bg-gradient-to-br from-[#00E478] to-[#00FF87] text-[#00210c] font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {/* FIX: single style attribute, no duplicate */}
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {generating ? 'hourglass_empty' : 'auto_awesome'}
              </span>
              {generating ? 'Generating...' : 'Generate with AI'}
            </button>

            {/* Sequence Status */}
            {selected && (
              <div>
                <label className="block text-[10px] uppercase tracking-[0.05em] text-on-surface-variant mb-3">
                  Sequence Status
                </label>
                <div className="flex gap-3">
                  {sequenceStatus.map(({ day, done }) => (
                    <div
                      key={day}
                      className={`flex-1 py-2 px-3 rounded-xl text-center text-xs font-bold border ${
                        done
                          ? 'border-primary-fixed-dim/30 bg-primary-container/10 text-primary-fixed-dim'
                          : 'border-outline-variant/20 text-on-surface-variant'
                      }`}
                    >
                      {done && (
                        <span className="material-symbols-outlined text-[12px] mr-1">check</span>
                      )}
                      {day}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Preview & Send */}
          <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/10 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold font-manrope text-lg">Preview & Send</h3>
              {/* Source badge — shows whether message came from AI or template */}
              {messageSource && (
                <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider ${
                  messageSource === 'ai'
                    ? 'bg-primary-container/10 text-primary-fixed-dim'
                    : 'bg-surface-container-high text-on-surface-variant'
                }`}>
                  {messageSource === 'ai' ? '✦ AI Generated' : 'Template'}
                </span>
              )}
            </div>

            {/* WhatsApp Preview */}
            <div className="flex-1 bg-[#0a0a0a] rounded-xl p-6 mb-6 min-h-[200px] flex flex-col">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-outline-variant/10">
                <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-white text-[16px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    chat
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-on-surface">{selected?.name || 'Member Name'}</p>
                  <p className="text-[10px] text-on-surface-variant">{selected?.phone || '+91 XXXXX XXXXX'}</p>
                </div>
              </div>

              {generating ? (
                <div className="flex-1 space-y-2 animate-pulse">
                  <div className="h-3 bg-surface-container-high rounded w-full" />
                  <div className="h-3 bg-surface-container-high rounded w-5/6" />
                  <div className="h-3 bg-surface-container-high rounded w-4/5" />
                  <div className="h-3 bg-surface-container-high rounded w-3/4" />
                </div>
              ) : message ? (
                <div className="bg-[#005C4B] rounded-xl rounded-tl-none px-4 py-3 max-w-[85%]">
                  <p className="text-sm text-white leading-relaxed whitespace-pre-wrap">{message}</p>
                  <p className="text-[10px] text-white/50 text-right mt-2">
                    {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-4xl mb-2 block opacity-30">auto_awesome</span>
                    <p className="text-sm">Select a member and generate a message</p>
                  </div>
                </div>
              )}
            </div>

            {/* Edit Textarea */}
            {message && (
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={4}
                className="w-full bg-surface-container-lowest border border-outline-variant/20 focus:border-primary-fixed-dim/50 rounded-xl px-4 py-3 text-sm text-on-surface mb-4 resize-none"
                placeholder="Edit the message before sending..."
              />
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleSendWhatsApp}
                disabled={!message || !selected}
                className="flex-1 py-3 rounded-xl bg-[#25D366] text-white font-bold flex items-center justify-center gap-2 hover:bg-[#22c35e] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  chat
                </span>
                {sent ? 'Sent! Send Again' : 'Send on WhatsApp'}
              </button>
              {message && (
                <button
                  onClick={() => navigator.clipboard.writeText(message)}
                  className="px-4 py-3 rounded-xl border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container transition-all"
                  title="Copy message"
                >
                  <span className="material-symbols-outlined">content_copy</span>
                </button>
              )}
            </div>

            {sent && (
              <p className="text-xs text-primary-fixed-dim text-center mt-3 flex items-center justify-center gap-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                WhatsApp opened! Message logged in activity.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
