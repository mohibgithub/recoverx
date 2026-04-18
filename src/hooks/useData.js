import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// ─── Shared helper: get current authed user id ─────────────────────────────────
async function getGymId() {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id ?? null
}

// ─── useMembers ────────────────────────────────────────────────────────────────
export function useMembers() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setMembers(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  const addMember = async (memberData) => {
    const gymId = await getGymId()
    if (!gymId) return { data: null, error: { message: 'Not authenticated' } }

    // Remove empty strings so DB defaults apply cleanly
    const clean = Object.fromEntries(
      Object.entries(memberData).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    )

    const { data, error } = await supabase
      .from('members')
      .insert([{ ...clean, gym_id: gymId }])
      .select()
      .single()

    if (!error && data) setMembers(prev => [data, ...prev])
    return { data, error }
  }

  const updateMember = async (id, updates) => {
    const { data, error } = await supabase
      .from('members')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (!error && data) setMembers(prev => prev.map(m => m.id === id ? data : m))
    return { data, error }
  }

  const deleteMember = async (id) => {
    const { error } = await supabase.from('members').delete().eq('id', id)
    if (!error) setMembers(prev => prev.filter(m => m.id !== id))
    return { error }
  }

  // FIX: markPaid accepts full member object, inserts payment_logs + activity_logs with gym_id
  const markPaid = async (member) => {
    const gymId = await getGymId()
    if (!gymId) return { error: { message: 'Not authenticated' } }

    const paidAmount = Number(member.due_amount) || 0
    const daysOver = getDaysOverdue(member.due_date)

    // 1. Update member row
    const { data: updatedMember, error: updateError } = await supabase
      .from('members')
      .update({ status: 'paid', last_paid_at: new Date().toISOString(), due_amount: 0 })
      .eq('id', member.id)
      .select()
      .single()

    if (updateError) return { error: updateError }
    setMembers(prev => prev.map(m => m.id === member.id ? updatedMember : m))

    // 2. Insert payment_log — this is the single source of truth for recovered revenue
    await supabase.from('payment_logs').insert([{
      member_id: member.id,
      gym_id: gymId,
      amount: paidAmount,
      sequence_day: daysOver,
      notes: `Marked paid. Plan: ${member.plan || 'N/A'}`,
      paid_at: new Date().toISOString(),
    }])

    // 3. Insert activity_log with all required fields for RLS
    await supabase.from('activity_logs').insert([{
      gym_id: gymId,
      member_id: member.id,
      message: `Payment Confirmed from ${member.name}`,
      type: 'payment',
      amount: paidAmount,
      note: `₹${paidAmount.toLocaleString('en-IN')} recovered`,
      created_at: new Date().toISOString(),
    }])

    return { data: updatedMember, error: null }
  }

  return { members, loading, error, addMember, updateMember, deleteMember, markPaid, refetch: fetchMembers }
}

// ─── useDashboard ──────────────────────────────────────────────────────────────
// FIX: recoveredThisMonth comes from payment_logs only — single source of truth
export function useDashboard() {
  const [stats, setStats] = useState({
    totalOverdue: 0,
    recoveredThisMonth: 0,
    membersPending: 0,
    recoveryRate: 0,
    todaysActions: [],
    recentActivity: [],
  })
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setLoading(true)
    try {
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

      const [membersRes, paymentsRes, logsRes] = await Promise.all([
        supabase.from('members').select('*'),
        supabase.from('payment_logs').select('amount').gte('paid_at', startOfMonth.toISOString()),
        supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(6),
      ])

      const members = membersRes.data || []

      // Overdue = due_date passed + not marked paid
      const overdueList = members.filter(m =>
        m.status !== 'paid' && getDaysOverdue(m.due_date) > 0
      )

      const totalOverdue = overdueList.reduce((sum, m) => sum + (Number(m.due_amount) || 0), 0)
      const recoveredThisMonth = (paymentsRes.data || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      const paidCount = members.filter(m => m.status === 'paid').length
      const recoveryRate = members.length > 0 ? Math.round((paidCount / members.length) * 100) : 0

      const todaysActions = overdueList
        .map(m => ({ ...m, daysOverdue: getDaysOverdue(m.due_date) }))
        .sort((a, b) => b.daysOverdue - a.daysOverdue)
        .slice(0, 5)

      setStats({
        totalOverdue,
        recoveredThisMonth,
        membersPending: overdueList.length,
        recoveryRate,
        todaysActions,
        recentActivity: logsRes.data || [],
      })
    } catch (e) {
      console.error('Dashboard fetch error:', e)
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])

  return { stats, loading, refetch: fetchStats }
}

// ─── useAuth ───────────────────────────────────────────────────────────────────
export function useAuth() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user ?? null
      setUser(u)
      if (u) _fetchProfile(u.id)
      else setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null
      setUser(u)
      if (u) _fetchProfile(u.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function _fetchProfile(userId) {
    const { data } = await supabase.from('gym_profiles').select('*').eq('id', userId).single()
    setProfile(data ?? null)
    setLoading(false)
  }

  // FIX: gymName is passed in and saved to gym_profiles
  const signUp = async (email, password, gymName = '') => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return { data, error }
    if (data.user) {
      await supabase.from('gym_profiles').insert([{
        id: data.user.id,
        gym_name: gymName.trim() || 'My Gym',
        email,
        created_at: new Date().toISOString(),
      }])
    }
    return { data, error }
  }

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password })
  const signOut = () => supabase.auth.signOut()

  return { user, profile, loading, signIn, signUp, signOut }
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
export function getDaysOverdue(dueDate) {
  if (!dueDate) return 0
  const diff = Date.now() - new Date(dueDate).getTime()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

export function getInitials(name = '') {
  return name.trim().split(/\s+/).map(n => n[0] ?? '').join('').toUpperCase().slice(0, 2) || '??'
}

// FIX: shared helper for logging WhatsApp message sends with gym_id + member_id
export async function logMessageSent(memberId, memberName, daysOverdue) {
  const gymId = await getGymId()
  if (!gymId) return
  await supabase.from('activity_logs').insert([{
    gym_id: gymId,
    member_id: memberId || null,
    message: `Automated Message Sent to ${memberName}`,
    type: 'message',
    note: `Sequence: Day ${daysOverdue} reminder`,
    created_at: new Date().toISOString(),
  }])
}
