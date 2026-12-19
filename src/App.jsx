import { useState, useEffect, useMemo } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import {
  LogOut, Download, Moon, Sun, Palette, QrCode,
  Share2, AlertCircle, Lock, RefreshCw, MessageCircle,
  Sparkles, Layers, Bell, Calendar, Clock, Check, Trash2,
  Plus, Scissors, Users, TrendingUp, RotateCcw, Building2,
  MapPin, Search, Store, ArrowLeft, Star, Heart, FileText, X, CreditCard, Copy, DollarSign, UserCheck
} from 'lucide-react'
import {
  APP_VERSION, ADMIN_WHATSAPP, THEMES, getTodayISO, formatDateTR,
  formatPhoneForWA, isValidTRPhone, formatMoney, generateSlots, isNewerVersion
} from './utils'
import AuthView, { BrandLogo, SplashScreen } from './components/AuthView'
import Marketplace from './components/Marketplace'
import PartnerDashboard from './components/PartnerDashboard'

export default function App() {
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('kr_theme') || 'indigo')
  const theme = THEMES[themeKey] || THEMES.indigo
  const [darkMode, setDarkMode] = useState(true)
  const [showSplash, setShowSplash] = useState(true)
  const [session, setSession] = useState(null)
  const [loadingAuth, setLoadingAuth] = useState(true)
  const [userRole, setUserRole] = useState(null)

  const [authTab, setAuthTab] = useState('customer')
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regBusinessName, setRegBusinessName] = useState('')
  const [authMsg, setAuthMsg] = useState({ type: '', text: '' })
  const [authSubmitting, setAuthSubmitting] = useState(false)

  const publicUserId = new URLSearchParams(window.location.search).get('randevu')

  const [activeTab, setActiveTab] = useState('overview')
  const [business, setBusiness] = useState(null)
  const [services, setServices] = useState([])
  const [appointments, setAppointments] = useState([])
  const [expenses, setExpenses] = useState([])
  const [staffList, setStaffList] = useState([])
  const [allReviews, setAllReviews] = useState([])
  const [loadingData, setLoadingData] = useState(false)
  const [newApptCount, setNewApptCount] = useState(0)

  const [formBizName, setFormBizName] = useState('')
  const [formCity, setFormCity] = useState('')
  const [formCategory, setFormCategory] = useState('Kuaför & Berber')
  const [formDesc, setFormDesc] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formIban, setFormIban] = useState('')
  const [formIbanName, setFormIbanName] = useState('')
  const [formDeposit, setFormDeposit] = useState('150')
  const [formWorkStart, setFormWorkStart] = useState('09:00')
  const [formWorkEnd, setFormWorkEnd] = useState('19:00')
  const [formClosedDays, setFormClosedDays] = useState([])

  const [appVersion, setAppVersion] = useState(APP_VERSION)
  const [updateInfo, setUpdateInfo] = useState(null)
  const [apkUpdate, setApkUpdate] = useState(null)
  const [qrModal, setQrModal] = useState(false)

  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [serviceName, setServiceName] = useState('')
  const [price, setPrice] = useState('')
  const [apptDate, setApptDate] = useState(getTodayISO())
  const [apptTime, setApptTime] = useState('14:00')
  const [clientNote, setClientNote] = useState('')
  const [selectedStaff, setSelectedStaff] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [editAppt, setEditAppt] = useState(null)

  const [newSvcName, setNewSvcName] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('')
  const [newSvcDuration, setNewSvcDuration] = useState('30')
  const [editSvc, setEditSvc] = useState(null)

  const [newExpTitle, setNewExpTitle] = useState('')
  const [newExpAmount, setNewExpAmount] = useState('')

  const [newStaffName, setNewStaffName] = useState('')
  const [newStaffTitle, setNewStaffTitle] = useState('Uzman')

  const [marketBusinesses, setMarketBusinesses] = useState([])
  const [marketSearch, setMarketSearch] = useState('')
  const [marketCat, setMarketCat] = useState('Tümü')
  const [marketSort, setMarketSort] = useState('newest')
  const [selectedBiz, setSelectedBiz] = useState(null)
  const [myAppointments, setMyAppointments] = useState([])
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kr_favorites') || '[]') } catch { return [] }
  })
  const [reviewAppt, setReviewAppt] = useState(null)

  const [pubBusiness, setPubBusiness] = useState(null)
  const [pubServices, setPubServices] = useState([])
  const [pubStaff, setPubStaff] = useState([])
  const [bookedSlots, setBookedSlots] = useState([])
  const [pubSelectedSvc, setPubSelectedSvc] = useState(null)
  const [pubSelectedStaff, setPubSelectedStaff] = useState('')
  const [pubDate, setPubDate] = useState(getTodayISO())
  const [pubTime, setPubTime] = useState('')
  const [pubNote, setPubNote] = useState('')
  const [pubSuccess, setPubSuccess] = useState(false)

  function cycleTheme() {
    const keys = Object.keys(THEMES)
    const next = keys[(keys.indexOf(themeKey) + 1) % keys.length]
    setThemeKey(next)
    localStorage.setItem('kr_theme', next)
  }

  useEffect(() => { const t = setTimeout(() => setShowSplash(false), 1800); return () => clearTimeout(t) }, [])

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getAppVersion().then((v) => setAppVersion(v)).catch(() => {})
      return window.electronAPI.onUpdateStatus((d) => setUpdateInfo(d))
    } else if (isConfigured) {
      supabase.from('app_versions').select('*').eq('platform', 'android').maybeSingle()
        .then(({ data }) => { if (data && isNewerVersion(data.latest_version, APP_VERSION)) setApkUpdate(data) })
        .catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let handle = null
    CapApp.addListener('appUrlOpen', async ({ url }) => {
      if (!url || !url.startsWith('com.kolayrandevu.pro://login-callback')) return
      await Browser.close().catch(() => {})
      const hash = url.split('#')[1]
      if (hash) {
        const p = new URLSearchParams(hash)
        if (p.get('access_token') && p.get('refresh_token')) {
          await supabase.auth.setSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token') })
          return
        }
      }
      const qs = url.split('?')[1]?.split('#')[0]
      if (qs) {
        const code = new URLSearchParams(qs).get('code')
        if (code) await supabase.auth.exchangeCodeForSession(code)
      }
    }).then((h) => { handle = h })
    return () => { if (handle) handle.remove() }
  }, [])

  useEffect(() => {
    if (isConfigured) {
      supabase.from('reviews').select('*').order('created_at', { ascending: false })
        .then(({ data }) => setAllReviews(data || [])).catch(() => {})
    }
  }, [session])

  useEffect(() => {
    if (!isConfigured) { setLoadingAuth(false); return }
    if (publicUserId) { loadPublicBusiness(publicUserId); return }
    supabase.auth.getSession().then(({ data: { session } }) => { setSession(session); setLoadingAuth(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [publicUserId])

  useEffect(() => {
    if (session?.user && !publicUserId) detectRoleAndLoad(session.user)
    else { setUserRole(null); setBusiness(null); setServices([]); setAppointments([]); setExpenses([]); setStaffList([]); setMarketBusinesses([]); setMyAppointments([]) }
  }, [session, publicUserId])

  // Canlı Randevu Dinleyicisi & Bildirim Sesi
  useEffect(() => {
    if (!business?.id) return
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'appointments', filter: `user_id=eq.${business.id}` }, (payload) => {
        setAppointments((prev) => [payload.new, ...prev])
        setNewApptCount((c) => c + 1)
        try {
          const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
          audio.play().catch(() => {})
        } catch {}
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [business?.id])

  useEffect(() => {
    const id = publicUserId || selectedBiz?.id
    if (id && pubDate) {
      supabase.rpc('get_booked_slots', { p_business_id: id, p_date: pubDate })
        .then(({ data }) => setBookedSlots((data || []).map((r) => r.appt_time)))
    }
  }, [publicUserId, selectedBiz, pubDate])

  const toggleFavorite = (id) => setFavorites((prev) => {
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    localStorage.setItem('kr_favorites', JSON.stringify(next))
    return next
  })

  const getBizRating = (bizId) => {
    const list = allReviews.filter((r) => r.business_id === bizId)
    if (!list.length) return null
    return { avg: Number((list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length).toFixed(1)), count: list.length, list }
  }

  async function loadPublicBusiness(userId) {
    setLoadingAuth(true)
    try {
      const [{ data: biz }, { data: svcs }, { data: staff }] = await Promise.all([
        supabase.from('businesses').select('*').eq('id', userId).maybeSingle(),
        supabase.from('services').select('*').eq('user_id', userId),
        supabase.from('staff').select('*').eq('user_id', userId),
      ])
      setPubBusiness(biz); setPubServices(svcs || []); setPubStaff(staff || [])
    } finally { setLoadingAuth(false) }
  }

  async function detectRoleAndLoad(user) {
    setLoadingData(true)
    try {
      const pendingOAuthRole = localStorage.getItem('oauth_pending_role'); localStorage.removeItem('oauth_pending_role')
      const expectedRole = localStorage.getItem('login_expected_role'); localStorage.removeItem('login_expected_role')
      let { data: biz } = await supabase.from('businesses').select('*').eq('id', user.id).maybeSingle()
      const actualRole = (user.user_metadata?.role === 'business' || biz || pendingOAuthRole === 'business') ? 'business' : 'customer'

      if (expectedRole && expectedRole !== actualRole) {
        await supabase.auth.signOut()
        setAuthMsg({ type: 'error', text: actualRole === 'business' ? 'Bu hesap bir İşletme hesabıdır! Lütfen "İşletme / Kuaför" sekmesinden giriş yapın.' : 'Bu hesap bir Müşteri hesabıdır! Lütfen "Müşteri Hesabı" sekmesinden giriş yapın.' })
        return
      }

      if (actualRole === 'business') {
        if (!biz) {
          const { data: inserted } = await supabase.from('businesses').insert({ id: user.id, business_name: user.user_metadata?.business_name || user.user_metadata?.full_name || 'İşletmem', phone: user.user_metadata?.phone || null }).select().single()
          biz = inserted
        }
        setUserRole('business'); setBusiness(biz)
        setFormBizName(biz?.business_name || ''); setFormCity(biz?.city || ''); setFormCategory(biz?.category || 'Kuaför & Berber')
        setFormDesc(biz?.description || ''); setFormPhone(biz?.phone || ''); setFormIban(biz?.iban || '')
        setFormIbanName(biz?.iban_name || ''); setFormDeposit(String(biz?.deposit_price ?? 150))
        setFormWorkStart(biz?.work_start || '09:00'); setFormWorkEnd(biz?.work_end || '19:00')
        setFormClosedDays(Array.isArray(biz?.closed_days) ? biz.closed_days : [])

        if (checkSubscriptionValid(biz)) {
          const [{ data: svcData }, { data: apptData }, { data: expData }, { data: staffData }] = await Promise.all([
            supabase.from('services').select('*').order('created_at', { ascending: false }),
            supabase.from('appointments').select('*').order('appt_date', { ascending: true }).order('appt_time', { ascending: true }),
            supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
            supabase.from('staff').select('*').order('created_at', { ascending: false }),
          ])
          setServices(svcData || []); setAppointments(apptData || []); setExpenses(expData || []); setStaffList(staffData || [])
        }
      } else {
        setUserRole('customer')
        await loadCustomerData(user)
      }
    } finally { setLoadingData(false) }
  }

  async function loadCustomerData(user) {
    setPubName(user.user_metadata?.full_name || user.email?.split('@')[0] || '')
    setPubPhone(user.user_metadata?.phone || '')
    const [{ data: bizList }, { data: myAppts }] = await Promise.all([
      supabase.from('businesses').select('*').order('created_at', { ascending: false }),
      supabase.from('appointments').select('*').eq('customer_id', user.id).order('appt_date', { ascending: false }),
    ])
    setMarketBusinesses(bizList || []); setMyAppointments(myAppts || [])
  }

  async function openShopForCustomer(biz) {
    setSelectedBiz(biz); setPubBusiness(biz); setPubSelectedSvc(null); setPubTime(''); setPubSuccess(false)
    const [{ data: svcs }, { data: stf }] = await Promise.all([
      supabase.from('services').select('*').eq('user_id', biz.id),
      supabase.from('staff').select('*').eq('user_id', biz.id),
    ])
    setPubServices(svcs || []); setPubStaff(stf || [])
  }

  const checkSubscriptionValid = (biz) => Boolean(biz?.is_active) && (!biz?.subscription_ends_at || new Date(biz.subscription_ends_at) > new Date())

  async function handlePublicBooking(e, mergedService) {
    e.preventDefault()
    const targetBizId = publicUserId || selectedBiz?.id
    if (!targetBizId || !mergedService) return
    if (!pubTime) { alert('Lütfen uygun bir saat seçin.'); return }
    if (!isValidTRPhone(pubPhone)) { alert('Lütfen geçerli bir cep telefonu numarası girin!'); return }
    const { error } = await supabase.from('appointments').insert({
      user_id: targetBizId, customer_id: session?.user?.id || null,
      client_name: pubName.trim(), client_phone: pubPhone.trim(),
      service_name: mergedService.name, price: mergedService.price,
      appt_date: pubDate, appt_time: pubTime,
      staff_name: pubSelectedStaff || null,
      notes: `${pubNote.trim() ? pubNote.trim() + ' | ' : ''}Kapora: ${pubBusiness?.deposit_price || 0} TL IBAN'a gönderildi bildirildi`,
      status: 'pending',
    })
    if (error) {
      if (error.code === '23505') { alert('Bu saat az önce başka biri tarafından alındı!'); setBookedSlots((p) => [...p, pubTime]); setPubTime('') }
      else alert('Hata: ' + error.message)
    } else {
      setPubSuccess(true); setBookedSlots((p) => [...p, pubTime])
      if (session?.user) loadCustomerData(session.user)
    }
  }

  async function handleCancelCustomerAppointment(id) {
    if (!confirm('Bu randevuyu iptal etmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (error) alert('İptal edilemedi: ' + error.message)
    else setMyAppointments((p) => p.filter((a) => a.id !== id))
  }

  async function handleSubmitReview(e) {
    e.preventDefault()
    if (!reviewAppt || !session?.user) return
    const { data, error } = await supabase.from('reviews').insert({
      business_id: reviewAppt.user_id, customer_id: session.user.id, appointment_id: reviewAppt.id,
      customer_name: reviewAppt.client_name || session.user.email?.split('@')[0] || 'Müşteri',
      rating: reviewRating, comment: reviewComment.trim(),
    }).select().single()
    if (error) alert('Yorum gönderilemedi: ' + error.message)
    else { setAllReviews((p) => [data, ...p]); setReviewAppt(null); setReviewRating(5); setReviewComment(''); alert('Değerlendirmeniz için teşekkürler!') }
  }

  async function handleAuth(e) {
    e.preventDefault(); setAuthMsg({ type: '', text: '' }); setAuthSubmitting(true)
    try {
      if (isRegister) {
        if (regPhone && !isValidTRPhone(regPhone)) throw new Error('Lütfen geçerli bir cep telefonu numarası girin!')
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { role: authTab, phone: regPhone.trim(), business_name: authTab === 'business' ? (regBusinessName.trim() || 'İşletmem') : undefined } },
        })
        if (error) throw error
        if (data.user && (!data.user.identities || data.user.identities.length === 0)) throw new Error('Bu e-posta adresiyle zaten bir hesap mevcut! Lütfen Giriş Yapın.')
        if (data.user && !data.session) { setAuthMsg({ type: 'success', text: 'Kayıt başarılı! E-posta onay linkini kontrol edin.' }); setIsRegister(false) }
      } else {
        localStorage.setItem('login_expected_role', authTab)
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) { localStorage.removeItem('login_expected_role'); throw error }
      }
    } catch (err) {
      const msg = err.message?.toLowerCase().includes('already registered') ? 'Bu e-posta adresiyle zaten bir hesap mevcut! Lütfen Giriş Yapın.' : (err.message || 'Bir hata oluştu.')
      setAuthMsg({ type: 'error', text: msg })
    } finally { setAuthSubmitting(false) }
  }

  async function handleGoogleLogin() {
    setAuthMsg({ type: '', text: '' })
    localStorage.setItem('oauth_pending_role', authTab)
    localStorage.setItem('login_expected_role', authTab)
    if (Capacitor.isNativePlatform()) {
      const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: 'com.kolayrandevu.pro://login-callback', skipBrowserRedirect: true } })
      if (error) { setAuthMsg({ type: 'error', text: error.message }); return }
      if (data?.url) await Browser.open({ url: data.url })
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setAuthMsg({ type: 'error', text: error.message })
  }

  async function handleSaveSettings(e) {
    e.preventDefault(); if (!business) return
    const { data, error } = await supabase.from('businesses').update({
      business_name: formBizName.trim(), city: formCity.trim(), category: formCategory, description: formDesc.trim(),
      phone: formPhone.trim(), iban: formIban.trim(), iban_name: formIbanName.trim(), deposit_price: Number(formDeposit) || 0,
      work_start: formWorkStart, work_end: formWorkEnd, closed_days: formClosedDays,
    }).eq('id', business.id).select().single()
    if (error) alert('Kaydedilemedi: ' + error.message)
    else if (data) { setBusiness(data); alert('İşletme profili kaydedildi!') }
  }

  async function handleAddExpense(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('expenses').insert({
      user_id: session.user.id, title: newExpTitle.trim(), amount: Number(newExpAmount) || 0, expense_date: getTodayISO()
    }).select().single()
    if (error) { alert('Hata: ' + error.message); return }
    setExpenses((p) => [data, ...p]); setNewExpTitle(''); setNewExpAmount('')
  }

  async function deleteExpense(id) {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (!error) setExpenses((p) => p.filter((x) => x.id !== id))
  }

  async function handleAddStaff(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('staff').insert({
      user_id: session.user.id, name: newStaffName.trim(), title: newStaffTitle.trim()
    }).select().single()
    if (error) { alert('Hata: ' + error.message); return }
    setStaffList((p) => [data, ...p]); setNewStaffName(''); setNewStaffTitle('Uzman')
  }

  async function deleteStaff(id) {
    const { error } = await supabase.from('staff').delete().eq('id', id)
    if (!error) setStaffList((p) => p.filter((x) => x.id !== id))
  }

  async function handleAddAppointment(e) {
    e.preventDefault()
    if (!isValidTRPhone(clientPhone)) { alert('Lütfen geçerli bir cep telefonu numarası girin!'); return }
    if (appointments.some((a) => a.appt_date === apptDate && a.appt_time === apptTime && a.status !== 'cancelled')) {
      alert(`${formatDateTR(apptDate)} saat ${apptTime} zaten dolu!`); return
    }
    const { data, error } = await supabase.from('appointments').insert({
      user_id: session.user.id, client_name: clientName.trim(), client_phone: clientPhone.trim(),
      service_name: serviceName.trim(), price: Number(price) || 0, appt_date: apptDate, appt_time: apptTime,
      staff_name: selectedStaff || null, notes: clientNote.trim(), status: 'pending',
    }).select().single()
    if (error) { alert('Hata: ' + error.message); return }
    setAppointments((p) => [...p, data].sort((a, b) => (a.appt_date + a.appt_time).localeCompare(b.appt_date + b.appt_time)))
    setClientName(''); setClientPhone(''); setServiceName(''); setPrice(''); setClientNote(''); setSelectedStaff('')
  }

  async function handleSaveEditAppt(e) {
    e.preventDefault(); if (!editAppt) return
    const { data, error } = await supabase.from('appointments').update({
      client_name: editAppt.client_name.trim(), client_phone: editAppt.client_phone.trim(),
      service_name: editAppt.service_name.trim(), price: Number(editAppt.price) || 0,
      appt_date: editAppt.appt_date, appt_time: editAppt.appt_time, staff_name: editAppt.staff_name || null, notes: editAppt.notes || '',
    }).eq('id', editAppt.id).select().single()
    if (error) alert('Güncellenemedi: ' + error.message)
    else if (data) { setAppointments((p) => p.map((a) => (a.id === data.id ? data : a))); setEditAppt(null) }
  }

  async function updateApptStatus(appt, status) {
    const { data, error } = await supabase.from('appointments').update({ status }).eq('id', appt.id).select().single()
    if (!error && data) setAppointments((p) => p.map((a) => (a.id === appt.id ? data : a)))
  }

  async function deleteAppointment(id) {
    if (!confirm('Randevuyu tamamen silmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (!error) setAppointments((p) => p.filter((a) => a.id !== id))
  }

  async function handleAddService(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('services').insert({ user_id: session.user.id, name: newSvcName.trim(), price: Number(newSvcPrice) || 0, duration_min: Number(newSvcDuration) || 30 }).select().single()
    if (error) { alert('Hata: ' + error.message); return }
    setServices((p) => [data, ...p]); setNewSvcName(''); setNewSvcPrice(''); setNewSvcDuration('30')
  }

  async function handleSaveEditSvc(e) {
    e.preventDefault(); if (!editSvc) return
    const { data, error } = await supabase.from('services').update({ name: editSvc.name.trim(), price: Number(editSvc.price) || 0, duration_min: Number(editSvc.duration_min) || 30 }).eq('id', editSvc.id).select().single()
    if (error) alert('Güncellenemedi: ' + error.message)
    else if (data) { setServices((p) => p.map((s) => (s.id === data.id ? data : s))); setEditSvc(null) }
  }

  async function deleteService(id) {
    const { error } = await supabase.from('services').delete().eq('id', id)
    if (!error) setServices((p) => p.filter((s) => s.id !== id))
  }

  const today = getTodayISO()
  const tomorrow = getTomorrowISO()

  const stats = useMemo(() => {
    const valid = appointments.filter((a) => a.status !== 'cancelled')
    const completed = appointments.filter((a) => a.status === 'completed')
    const revenue = completed.reduce((s, a) => s + Number(a.price || 0), 0)
    const totalExpense = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)
    const netProfit = revenue - totalExpense

    const svcCount = new Map()
    const svcRev = new Map()
    valid.forEach((a) => {
      svcCount.set(a.service_name, (svcCount.get(a.service_name) || 0) + 1)
      if (a.status === 'completed') svcRev.set(a.service_name, (svcRev.get(a.service_name) || 0) + Number(a.price || 0))
    })

    let topService = '-'
    let tc = 0
    for (const [k, v] of svcCount.entries()) if (v > tc) { tc = v; topService = k }

    const serviceBreakdown = Array.from(svcRev.entries())
      .map(([name, total]) => ({ name, total, pct: revenue > 0 ? Math.round((total / revenue) * 100) : 0 }))
      .sort((a, b) => b.total - a.total).slice(0, 5)

    return {
      todayCount: appointments.filter((a) => a.appt_date === today && a.status !== 'cancelled').length,
      pendingCount: appointments.filter((a) => a.status === 'pending').length,
      revenue,
      totalExpense,
      netProfit,
      topService,
      serviceBreakdown,
      totalCount: valid.length,
    }
  }, [appointments, expenses, today])

  const next7DaysPills = useMemo(() => {
    const list = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() + i)
      const iso = toISO(d)
      const count = appointments.filter((a) => a.appt_date === iso && a.status !== 'cancelled').length
      list.push({ iso, label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : `${String(d.getDate()).padStart(2, '0')} ${DAY_LABELS.find((x) => x.id === d.getDay())?.short || ''}`, count })
    }
    return list
  }, [appointments])

  const nextUpcomingAppt = useMemo(() => {
    const nowT = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`
    return appointments.find((a) => a.status === 'pending' && (a.appt_date > today || (a.appt_date === today && a.appt_time >= nowT))) || null
  }, [appointments, today])

  const last7DaysChart = useMemo(() => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const iso = toISO(d)
      days.push({ iso, label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`, total: appointments.filter((a) => a.appt_date === iso && a.status === 'completed').reduce((s, a) => s + Number(a.price || 0), 0) })
    }
    const max = Math.max(...days.map((d) => d.total), 1)
    return days.map((d) => ({ ...d, pct: Math.round((d.total / max) * 100) }))
  }, [appointments])

  const filteredAppointments = useMemo(() => {
    const q = search.toLowerCase().trim()
    return appointments.filter((a) => {
      if (q && !a.client_name.toLowerCase().includes(q) && !a.service_name.toLowerCase().includes(q)) return false
      if (selectedDayPill && a.appt_date !== selectedDayPill) return false
      if (filterStatus === 'today') return a.appt_date === today
      if (filterStatus === 'tomorrow') return a.appt_date === tomorrow
      if (filterStatus !== 'all') return a.status === filterStatus
      return true
    })
  }, [appointments, search, filterStatus, selectedDayPill, today, tomorrow])

  const customersSummary = useMemo(() => {
    const map = new Map()
    appointments.forEach((a) => {
      const key = formatPhoneForWA(a.client_phone) || a.client_name.toLowerCase()
      const ex = map.get(key)
      if (!ex) map.set(key, { key, name: a.client_name, phone: a.client_phone, lastDate: a.appt_date, visits: 1, noShows: a.status === 'cancelled' ? 1 : 0, totalSpent: a.status === 'completed' ? Number(a.price || 0) : 0 })
      else { ex.visits++; if (a.status === 'cancelled') ex.noShows++; if (a.appt_date > ex.lastDate) ex.lastDate = a.appt_date; if (a.status === 'completed') ex.totalSpent += Number(a.price || 0) }
    })
    return Array.from(map.values()).map((c) => ({ ...c, daysSince: Math.max(0, Math.floor((Date.now() - new Date(c.lastDate)) / 86400000)) })).sort((a, b) => b.daysSince - a.daysSince)
  }, [appointments])

  const filteredMarket = useMemo(() => {
    const q = marketSearch.toLowerCase().trim()
    const list = marketBusinesses.filter((b) => {
      if (marketCat === '❤️ Favoriler' && !favorites.includes(b.id)) return false
      if (marketCat !== 'Tümü' && marketCat !== '❤️ Favoriler' && (b.category || 'Kuaför & Berber') !== marketCat) return false
      return !q || b.business_name.toLowerCase().includes(q) || (b.city || '').toLowerCase().includes(q)
    })
    return marketSort === 'rating' ? [...list].sort((a, b) => (getBizRating(b.id)?.avg || 0) - (getBizRating(a.id)?.avg || 0)) : list
  }, [marketBusinesses, marketSearch, marketCat, marketSort, favorites, allReviews])

  const cardBg = darkMode ? 'glass-panel text-white' : 'glass-panel-light text-slate-800'
  const inputBg = darkMode ? 'bg-white/5 border-white/10 text-white placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900'
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500'

  const updateBanner = (updateInfo || apkUpdate) && (
    <div className="fixed bottom-16 md:bottom-6 right-6 z-50 max-w-sm w-[calc(100%-3rem)] glass-panel text-white p-4 rounded-3xl shadow-2xl border border-white/20 flex items-center justify-between gap-4">
      {updateInfo ? (
        <>
          <div>
            <p className="text-xs font-black text-indigo-300">
              {updateInfo.status === 'available' ? `Yeni Güncelleme (v${updateInfo.version})` : updateInfo.status === 'downloading' ? `İndiriliyor... %${Math.round(updateInfo.percent || 0)}` : 'Hazır! Yeniden başlatılıyor...'}
            </p>
            <p className="text-[11px] text-slate-300">Yeni özellikleri kullanmak için güncelleyin.</p>
          </div>
          {updateInfo.status === 'available' && (
            <button onClick={() => { setUpdateInfo({ ...updateInfo, status: 'downloading', percent: 0 }); window.electronAPI?.startDownload() }} className={`flex items-center gap-1.5 text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0 ${theme.btn}`}>
              <Download className="w-3.5 h-3.5" /> Güncelle
            </button>
          )}
        </>
      ) : (
        <>
          <div>
            <p className="text-xs font-black text-amber-300">📱 Yeni APK Mevcut (v{apkUpdate.latest_version})</p>
            <p className="text-[11px] text-slate-300">{apkUpdate.release_notes || 'Yeni sürümü hemen indirin.'}</p>
          </div>
          <a href={apkUpdate.download_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-4 py-2 rounded-xl shrink-0">
            <Download className="w-3.5 h-3.5" /> İndir
          </a>
        </>
      )}
    </div>
  )

  if (showSplash && !publicUserId) return <SplashScreen appVersion={appVersion} />

  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-xs">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-400 font-bold">İşletme bulunamadı.</div>
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[140px] -top-40 -left-40" />
        <div className="relative z-10 w-full">
          <Marketplace
            theme={theme} darkMode={true} cardBg="glass-panel text-white" inputBg="bg-white/5 border-white/10 text-white" mutedText="text-slate-400"
            marketBusinesses={[pubBusiness]} marketSearch="" setMarketSearch={() => {}} marketCat="Tümü" setMarketCat={() => {}}
            marketSort="newest" setMarketSort={() => {}} favorites={[]} toggleFavorite={() => {}} getBizRating={getBizRating}
            openShopForCustomer={() => {}} selectedBiz={pubBusiness} setSelectedBiz={() => {}} pubServices={pubServices}
            bookedSlots={bookedSlots} pubDate={pubDate} setPubDate={setPubDate} pubTime={pubTime} setPubTime={setPubTime}
            pubName={pubName} setPubName={setPubName} pubPhone={pubPhone} setPubPhone={setPubPhone} pubNote={pubNote} setPubNote={setPubNote}
            pubSuccess={pubSuccess} setPubSuccess={setPubSuccess} handlePublicBooking={handlePublicBooking} myAppointments={[]}
            handleCancelCustomerAppointment={() => {}} setReviewAppt={() => {}} allReviews={allReviews} userEmail={null}
          />
        </div>
      </div>
    )
  }

  if (!isConfigured) return <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white"><AlertCircle className="w-5 h-5 mr-2 text-rose-500" />Supabase .env ayarlarını kontrol edin.</div>
  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-xs bg-slate-950">Yükleniyor...</div>

  if (!session) {
    return (
      <AuthView
        theme={theme} authTab={authTab} setAuthTab={setAuthTab} isRegister={isRegister} setIsRegister={setIsRegister}
        email={email} setEmail={setEmail} password={password} setPassword={setPassword} regPhone={regPhone} setRegPhone={setRegPhone}
        regBusinessName={regBusinessName} setRegBusinessName={setRegBusinessName} authMsg={authMsg} setAuthMsg={setAuthMsg}
        authSubmitting={authSubmitting} onSubmit={handleAuth} onGoogleLogin={handleGoogleLogin} showGoogle={!window.electronAPI} updateBanner={updateBanner}
      />
    )
  }

  if (userRole === 'customer') {
    return (
      <div className={`min-h-screen transition-colors relative overflow-hidden ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-800'}`}>
        <div className="absolute w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[140px] -top-40 -left-40 pointer-events-none" />
        <div className="absolute w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[140px] -bottom-40 -right-40 pointer-events-none" />

        <header className="sticky top-4 z-40 max-w-5xl mx-auto px-4">
          <div className="glass-panel rounded-3xl p-3 px-5 flex items-center justify-between shadow-2xl">
            <div className="flex items-center gap-3"><BrandLogo size="md" /><div><h1 className="text-sm font-black tracking-tight text-white">KolayRandevu Keşfet</h1><p className="text-[11px] text-slate-400">{session.user.email}</p></div></div>
            <div className="flex items-center gap-1.5">
              <button onClick={cycleTheme} className="p-2 rounded-2xl glass-card hover:bg-white/10 transition" title="Tema Değiştir"><Palette className="w-4 h-4 text-indigo-400" /></button>
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-2xl glass-card hover:bg-white/10 transition">{darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}</button>
              <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold hover:bg-rose-500/20 transition"><LogOut className="w-3.5 h-3.5" /> Çıkış</button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8 pb-24 relative z-10">
          <Marketplace
            theme={theme} darkMode={darkMode} cardBg={cardBg} inputBg={inputBg} mutedText={mutedText}
            marketBusinesses={marketBusinesses} marketSearch={marketSearch} setMarketSearch={setMarketSearch}
            marketCat={marketCat} setMarketCat={setMarketCat} marketSort={marketSort} setMarketSort={setMarketSort}
            favorites={favorites} toggleFavorite={toggleFavorite} getBizRating={getBizRating} openShopForCustomer={openShopForCustomer}
            selectedBiz={selectedBiz} setSelectedBiz={setSelectedBiz} pubServices={pubServices} bookedSlots={bookedSlots}
            pubDate={pubDate} setPubDate={setPubDate} pubTime={pubTime} setPubTime={setPubTime} pubName={pubName} setPubName={setPubName}
            pubPhone={pubPhone} setPubPhone={setPubPhone} pubNote={pubNote} setPubNote={setPubNote} pubSuccess={pubSuccess} setPubSuccess={setPubSuccess}
            handlePublicBooking={handlePublicBooking} myAppointments={myAppointments} handleCancelCustomerAppointment={handleCancelCustomerAppointment}
            setReviewAppt={setReviewAppt} allReviews={allReviews} userEmail={session.user.email}
          />
        </main>
        {updateBanner}
      </div>
    )
  }

  if (business && !checkSubscriptionValid(business)) {
    const waText = `Merhaba, KolayRandevu Pro aktivasyonu için yazıyorum. İşletme: ${business.business_name}, E-posta: ${session.user.email}`
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full glass-panel rounded-3xl p-8 text-center space-y-5 text-white">
          <div className="w-16 h-16 rounded-3xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto"><Lock className="w-8 h-8 text-amber-400" /></div>
          <h1 className="text-xl font-black">{business.is_active ? 'Abonelik Süresi Doldu' : 'Onay Bekliyor'}</h1>
          <a href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl text-xs transition shadow-lg"><MessageCircle className="w-4 h-4" /> WhatsApp Aktivasyon</a>
          <button onClick={() => detectRoleAndLoad(session.user)} className="w-full glass-card py-2.5 rounded-2xl text-xs font-bold flex justify-center items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Kontrol Et</button>
          <button onClick={() => supabase.auth.signOut()} className="text-xs text-slate-500 hover:text-white">Çıkış Yap</button>
        </div>
        {updateBanner}
      </div>
    )
  }

  const navItems = [
    { id: 'overview', label: 'Genel Bakış', icon: Layers },
    { id: 'appointments', label: 'Randevular', icon: Calendar },
    { id: 'services', label: `Hizmetler (${services.length})`, icon: Scissors },
    { id: 'recall', label: `Geri Çağırma (${customersSummary.length})`, icon: Users },
    { id: 'settings', label: 'Profil & Saatler', icon: Building2 },
  ]

  const bookingLink = session?.user ? `${window.location.origin}?randevu=${session.user.id}` : ''

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors relative overflow-hidden ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-800'}`}>
      <div className="absolute w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[140px] -top-40 -left-40 pointer-events-none" />
      <div className="absolute w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[140px] -bottom-40 -right-40 pointer-events-none" />

      {/* SOL DOCK MENÜ */}
      <aside className={`hidden md:flex w-72 shrink-0 flex-col justify-between p-6 sticky top-0 h-screen z-30 ${darkMode ? 'border-r border-white/5 bg-slate-950/80 backdrop-blur-2xl' : 'border-r border-slate-200 bg-white/80 backdrop-blur-2xl'}`}>
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div className="overflow-hidden">
              <h1 className="text-sm font-black truncate">{business?.business_name}</h1>
              <p className="text-[11px] text-slate-400 truncate">{session.user.email}</p>
            </div>
          </div>
          <nav className="space-y-2">
            {navItems.map((it) => {
              const I = it.icon
              const active = activeTab === it.id
              return (
                <button
                  key={it.id}
                  onClick={() => setActiveTab(it.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                    active ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <I className="w-4 h-4" />
                  {it.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-white/5">
          {newApptCount > 0 && (
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between">
              <span>🔔 {newApptCount} Yeni Talep!</span>
              <button onClick={() => setNewApptCount(0)} className="text-[10px] underline">Temizle</button>
            </div>
          )}
          <button onClick={() => setQrModal(true)} className="w-full py-3 rounded-2xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 hover:opacity-95 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition">
            <QrCode className="w-4 h-4" /> Canlı QR Kodunu Aç
          </button>
          <button onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı!') }} className="w-full py-2.5 rounded-2xl text-xs font-bold glass-card flex items-center justify-center gap-2 hover:bg-white/10 transition">
            <Share2 className="w-3.5 h-3.5" /> Linki Kopyala
          </button>
          <div className="flex gap-2">
            <button onClick={() => setDarkMode(!darkMode)} className="flex-1 py-2.5 rounded-2xl glass-card text-xs font-bold flex justify-center items-center gap-1.5">
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
              {darkMode ? 'Açık' : 'Koyu'}
            </button>
            <button onClick={() => supabase.auth.signOut()} className="flex-1 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex justify-center items-center gap-1.5 hover:bg-rose-500/20">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-500">KolayRandevu Pro v{appVersion}</p>
        </div>
      </aside>

      {/* MOBİL ÜST BAR */}
      <header className="md:hidden border-b border-white/5 p-4 flex items-center justify-between sticky top-0 z-30 glass-panel">
        <div className="flex items-center gap-2.5"><BrandLogo size="md" /><span className="font-black text-sm">{business?.business_name}</span></div>
        <div className="flex gap-1.5">
          {newApptCount > 0 && <span className="bg-amber-400 text-slate-950 font-black px-2 py-1 rounded-xl text-[10px]">🔔 {newApptCount}</span>}
          <button onClick={() => setQrModal(true)} className="p-2 rounded-xl glass-card"><QrCode className="w-4 h-4" /></button>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-xl glass-card">{darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}</button>
          <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-xl text-rose-400"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      {/* İŞLETME İÇERİK */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl mx-auto w-full space-y-6 pb-28 md:pb-8 relative z-10">
        {loadingData && <p className="text-xs text-indigo-400 animate-pulse">Veriler senkronize ediliyor...</p>}

        {/* 1. GENEL BAKIŞ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div><h2 className="text-xl font-black">Genel Bakış & Net Kâr</h2><p className="text-xs text-slate-400">Canlı ciro, giderler ve performans özeti</p></div>
              <button onClick={exportAppointmentsCSV} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition"><FileSpreadsheet className="w-4 h-4" /> Excel Rapor İndir</button>
            </div>

            {nextUpcomingAppt && (
              <div className={`bg-gradient-to-r ${theme.grad} text-white p-5 rounded-3xl shadow-lg flex flex-wrap justify-between items-center gap-3`}>
                <div>
                  <span className="text-[10px] font-bold uppercase bg-white/20 px-2.5 py-0.5 rounded-full">⏰ Sıradaki Müşterin</span>
                  <h3 className="text-lg font-black mt-1">{nextUpcomingAppt.client_name} • {nextUpcomingAppt.service_name}</h3>
                  <p className="text-xs text-white/85">{formatDateTR(nextUpcomingAppt.appt_date)} — {nextUpcomingAppt.appt_time} • {formatMoney(nextUpcomingAppt.price)} • 📞 {nextUpcomingAppt.client_phone}</p>
                </div>
                <button onClick={() => sendWhatsAppReminder(nextUpcomingAppt)} className="bg-white text-slate-900 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5"><MessageCircle className="w-4 h-4 text-emerald-600" /> Hatırlat</button>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className="text-xs text-slate-400">Bugün</p><p className="text-3xl font-black mt-1">{stats.todayCount}</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className="text-xs text-slate-400">Bekleyen</p><p className="text-3xl font-black text-amber-400 mt-1">{stats.pendingCount}</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className="text-xs text-slate-400">Toplam Ciro</p><p className="text-3xl font-black text-emerald-400 mt-1">{formatMoney(stats.revenue)}</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}>
                <p className="text-xs text-slate-400">Net Kâr (Ciro - Gider)</p>
                <p className={`text-3xl font-black mt-1 ${stats.netProfit >= 0 ? 'text-indigo-400' : 'text-rose-400'}`}>{formatMoney(stats.netProfit)}</p>
              </div>
            </div>

            {/* Gider Ekleme & Ciro Grafiği */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className={`lg:col-span-6 p-6 rounded-3xl border space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-bold flex items-center gap-2"><DollarSign className="w-4 h-4 text-rose-400" /> Dükkan Gideri Ekle (Kira, Malzeme...)</h3>
                <form onSubmit={handleAddExpense} className="flex gap-2">
                  <input type="text" required placeholder="Gider Başlığı" value={newExpTitle} onChange={(e) => setNewExpTitle(e.target.value)} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <input type="number" required min="0" placeholder="Tutar (₺)" value={newExpAmount} onChange={(e) => setNewExpAmount(e.target.value)} className={`w-28 px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <button type="submit" className="px-4 bg-rose-600 text-white rounded-xl text-xs font-bold">Ekle</button>
                </form>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {expenses.map((e) => (
                    <div key={e.id} className="p-3 rounded-xl bg-white/5 flex justify-between items-center text-xs">
                      <span>{e.title} ({formatDateTR(e.expense_date)})</span>
                      <div className="flex items-center gap-2"><span className="font-bold text-rose-400">-{formatMoney(e.amount)}</span><button onClick={() => deleteExpense(e.id)} className="text-rose-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`lg:col-span-6 p-6 rounded-3xl border space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-bold flex items-center gap-2"><TrendingUp className={`w-4 h-4 ${theme.accent}`} /> Son 7 Günlük Kazanç</h3>
                <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
                  {last7DaysChart.map((d) => (
                    <div key={d.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[10px] font-bold opacity-70">{d.total > 0 ? `${d.total}₺` : ''}</span>
                      <div className="w-full max-w-[32px] bg-slate-500/15 rounded-xl h-20 flex items-end overflow-hidden">
                        <div style={{ height: `${Math.max(d.pct, d.total > 0 ? 12 : 4)}%` }} className={`w-full bg-gradient-to-t ${theme.bar} rounded-xl`} />
                      </div>
                      <span className="text-[10px] text-slate-400">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. RANDEVULAR & PERSONEL */}
        {activeTab === 'appointments' && (
          <div className="space-y-5">
            <div className={`p-3 rounded-2xl border flex gap-2 overflow-x-auto ${cardBg}`}>
              <button onClick={() => setSelectedDayPill('')} className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${selectedDayPill === '' ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}>Tüm Günler</button>
              {next7DaysPills.map((d) => (
                <button key={d.iso} onClick={() => setSelectedDayPill(d.iso)} className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 ${selectedDayPill === d.iso ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}>
                  <span>{d.label}</span><span className="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px]">{d.count}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className={`lg:col-span-4 p-5 rounded-3xl border ${cardBg}`}>
                <h2 className="font-bold mb-4">Yeni Randevu Ekle</h2>
                <form onSubmit={handleAddAppointment} className="space-y-3">
                  {services.length > 0 && <select defaultValue="" onChange={(e) => { const s = services.find((x) => x.id === e.target.value); if (s) { setServiceName(s.name); setPrice(String(s.price)) } }} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`}><option value="">-- Hizmet Seç --</option>{services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.price} ₺)</option>)}</select>}
                  {staffList.length > 0 && <select value={selectedStaff} onChange={(e) => setSelectedStaff(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`}><option value="">-- Personel / Koltuk Seç (İsteğe Bağlı) --</option>{staffList.map((st) => <option key={st.id} value={st.name}>{st.name} ({st.title})</option>)}</select>}
                  <input type="text" required placeholder="Müşteri Adı" value={clientName} onChange={(e) => setClientName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <input type="tel" required placeholder="Telefon" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required placeholder="İşlem" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                    <input type="number" required min="0" placeholder="Ücret (₺)" value={price} onChange={(e) => setPrice(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                    <input type="time" required value={apptTime} onChange={(e) => setApptTime(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  </div>
                  <div className="flex flex-wrap gap-1">{['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30'].map((t) => <button key={t} type="button" onClick={() => setApptTime(t)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${apptTime === t ? `${theme.btn} text-white` : 'border-slate-300/30'}`}>{t}</button>)}</div>
                  <input type="text" placeholder="Not (İsteğe bağlı)" value={clientNote} onChange={(e) => setClientNote(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-xl text-xs flex justify-center gap-1 ${theme.btn}`}><Plus className="w-4 h-4" /> Kaydet</button>
                </form>
              </section>

              <section className={`lg:col-span-8 p-5 rounded-3xl border space-y-4 ${cardBg}`}>
                <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">Randevular</h2><input type="text" placeholder="Ara..." value={search} onChange={(e) => setSearch(e.target.value)} className={`px-3 py-1.5 rounded-lg border text-xs ${inputBg}`} /></div>
                <div className="flex flex-wrap gap-1.5">
                  {[['all', 'Tümü'], ['today', 'Bugün'], ['tomorrow', 'Yarın'], ['pending', 'Bekleyen'], ['completed', 'Onaylı'], ['cancelled', 'Gelmedi']].map(([k, l]) => <button key={k} onClick={() => setFilterStatus(k)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filterStatus === k ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}>{l}</button>)}
                </div>
                <div className="space-y-3">
                  {filteredAppointments.length === 0 ? <p className={`text-center py-8 text-xs ${mutedText}`}>Randevu yok.</p> : filteredAppointments.map((a) => {
                    const isDone = a.status === 'completed', isCan = a.status === 'cancelled'
                    return (
                      <div key={a.id} className="p-4 rounded-2xl border border-slate-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className={`font-bold ${isDone || isCan ? 'line-through opacity-60' : ''}`}>{a.client_name} <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${isDone ? 'bg-emerald-500/20 text-emerald-500' : isCan ? 'bg-rose-500/20 text-rose-500' : 'bg-amber-500/20 text-amber-500'}`}>{isDone ? 'Onaylandı' : isCan ? 'Gelmedi' : 'Bekliyor'}</span></p>
                          <p className={`text-xs ${mutedText}`}>{formatDateTR(a.appt_date)} • {a.appt_time} {a.staff_name ? `• 👤 ${a.staff_name}` : ''} • {a.service_name} • <span className="font-bold text-emerald-500">{formatMoney(a.price)}</span> • {a.client_phone}</p>
                          {a.notes && <p className="text-[11px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg inline-block">Not: {a.notes}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button onClick={() => sendWhatsAppReceipt(a)} className={`px-2.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1 ${theme.btn}`}><FileText className="w-3.5 h-3.5" /> Fiş</button>
                          <button onClick={() => sendWhatsAppReminder(a)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> Hatırlat</button>
                          <button onClick={() => setEditAppt({ ...a })} className="p-1.5 rounded-lg border border-slate-300/40"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => updateApptStatus(a, isDone ? 'pending' : 'completed')} className="px-2.5 py-1.5 rounded-lg border border-slate-300/40 text-xs font-bold flex items-center gap-1">{isDone ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />} {isDone ? 'Geri' : 'Onayla'}</button>
                          {a.status === 'pending' && <button onClick={() => updateApptStatus(a, 'cancelled')} className="px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-600 text-xs font-bold flex items-center gap-1"><X className="w-3.5 h-3.5" /> Gelmedi</button>}
                          <button onClick={() => deleteAppointment(a.id)} className="p-1.5 text-rose-500"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* 3. HİZMETLER & PERSONELLER */}
        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-6">
              <form onSubmit={handleAddService} className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
                <h2 className="font-bold">Yeni Hizmet Ekle</h2>
                <input type="text" required placeholder="Hizmet Adı" value={newSvcName} onChange={(e) => setNewSvcName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" required min="0" placeholder="Fiyat (₺)" value={newSvcPrice} onChange={(e) => setNewSvcPrice(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <input type="number" required min="5" placeholder="Süre (dk)" value={newSvcDuration} onChange={(e) => setNewSvcDuration(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                </div>
                <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>+ Hizmet Kaydet</button>
              </form>

              <form onSubmit={handleAddStaff} className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
                <h2 className="font-bold">Personel / Koltuk Ekle</h2>
                <input type="text" required placeholder="Personel Adı (örn: Ahmet Usta)" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                <input type="text" placeholder="Unvan (örn: Kıdemli Berber)" value={newStaffTitle} onChange={(e) => setNewStaffTitle(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                <button type="submit" className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs">+ Personel Ekle</button>
              </form>
            </div>

            <div className={`lg:col-span-8 p-5 rounded-3xl border space-y-6 ${cardBg}`}>
              <div>
                <h3 className="font-bold mb-3">Kayıtlı Hizmetler</h3>
                {services.length === 0 ? <p className={`text-xs ${mutedText}`}>Henüz hizmet yok.</p> : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {services.map((s) => (
                      <div key={s.id} className="p-3.5 rounded-2xl border border-slate-200/40 flex justify-between items-center text-xs">
                        <div><p className="font-bold">{s.name}</p><p className={mutedText}>{formatMoney(s.price)} • {s.duration_min} dk</p></div>
                        <div className="flex gap-1"><button onClick={() => setEditSvc({ ...s })} className="p-1"><Pencil className="w-3.5 h-3.5" /></button><button onClick={() => deleteService(s.id)} className="text-rose-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200/20">
                <h3 className="font-bold mb-3">Personel / Koltuklar ({staffList.length})</h3>
                {staffList.length === 0 ? <p className={`text-xs ${mutedText}`}>Henüz personel eklenmedi.</p> : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {staffList.map((st) => (
                      <div key={st.id} className="p-3.5 rounded-2xl border border-slate-200/40 flex justify-between items-center text-xs">
                        <div><p className="font-bold flex items-center gap-1"><UserCheck className="w-3.5 h-3.5 text-amber-400" /> {st.name}</p><p className={mutedText}>{st.title}</p></div>
                        <button onClick={() => deleteStaff(st.id)} className="text-rose-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. GERİ ÇAĞIRMA */}
        {activeTab === 'recall' && (
          <section className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="font-bold">Müşteri Geri Çağırma & Güvenilirlik</h2>
            {customersSummary.length === 0 ? <p className={`text-xs ${mutedText}`}>Henüz müşteri yok.</p> : customersSummary.map((c) => (
              <div key={c.key} className="p-4 rounded-2xl border border-slate-200/40 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <p className="font-bold">{c.name} <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${c.daysSince >= 30 ? 'bg-rose-500/20 text-rose-500' : 'bg-indigo-500/15 text-indigo-400'}`}>{c.daysSince === 0 ? 'Bugün' : `${c.daysSince} gün`}</span>{c.noShows > 0 && <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 font-bold">⚠️ {c.noShows} gelmedi</span>}</p>
                  <p className={`text-xs ${mutedText}`}>{c.phone} • {c.visits} ziyaret • {formatMoney(c.totalSpent)}</p>
                </div>
                <button onClick={() => sendWhatsAppRecall(c)} className={`px-3 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1 ${theme.btn}`}><MessageCircle className="w-3.5 h-3.5" /> Davet Et</button>
              </div>
            ))}
          </section>
        )}

        {/* 5. PROFİL & SAATLER & IBAN */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className={`max-w-xl p-6 rounded-3xl border space-y-3.5 ${cardBg}`}>
            <h2 className="font-bold flex items-center gap-2"><Building2 className={`w-5 h-5 ${theme.accent}`} /> İşletme Vitrin, Saatler & IBAN</h2>
            <input type="text" required placeholder="İşletme Adı" value={formBizName} onChange={(e) => setFormBizName(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="İl / İlçe" value={formCity} onChange={(e) => setFormCity(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
              <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`}>{CATEGORIES.filter((c) => c !== 'Tümü' && c !== '❤️ Favoriler').map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="tel" placeholder="WhatsApp Tel" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
              <input type="text" placeholder="Kısa Tanıtım" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={`text-[10px] ${mutedText}`}>Açılış</label><input type="time" value={formWorkStart} onChange={(e) => setFormWorkStart(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} /></div>
              <div><label className={`text-[10px] ${mutedText}`}>Kapanış</label><input type="time" value={formWorkEnd} onChange={(e) => setFormWorkEnd(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} /></div>
            </div>
            <div className="flex flex-wrap gap-1">{DAY_LABELS.map((d) => <button key={d.id} type="button" onClick={() => toggleClosedDay(d.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${formClosedDays.includes(d.id) ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300/30'}`}>{d.short}{formClosedDays.includes(d.id) ? ' ✕' : ''}</button>)}</div>
            <input type="text" placeholder="IBAN Sahibi" value={formIbanName} onChange={(e) => setFormIbanName(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <input type="text" placeholder="IBAN (TR...)" value={formIban} onChange={(e) => setFormIban(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs font-mono ${inputBg}`} />
            <input type="number" min="0" placeholder="Kapora (₺)" value={formDeposit} onChange={(e) => setFormDeposit(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <button type="submit" className={`w-full text-white font-bold py-3 rounded-xl text-xs ${theme.btn}`}>Ayarları Kaydet</button>
          </form>
        )}
      </main>

      {/* QR KOD MODALI */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-sm w-full glass-panel text-white rounded-3xl p-6 text-center space-y-4 shadow-2xl border border-white/20">
            <h3 className="text-lg font-black">{business?.business_name}</h3>
            <p className="text-xs text-slate-300">Bu QR kodu dükkan camınıza yapıştırın; müşteriler kamerayı okutup anında randevu alsın!</p>
            <div className="p-3 bg-white rounded-2xl inline-block shadow-xl"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(bookingLink)}`} alt="QR" className="w-56 h-56 rounded-xl" /></div>
            <div className="flex gap-2"><button onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı!') }} className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Linki Kopyala</button><button onClick={() => setQrModal(false)} className="px-4 glass-card rounded-xl text-xs font-bold">Kapat</button></div>
          </div>
        </div>
      )}

      {/* DÜZENLEME MODALLARI */}
      {editAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditAppt} className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold">Randevuyu Düzenle</h3>
            <input type="text" required value={editAppt.client_name} onChange={(e) => setEditAppt({ ...editAppt, client_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <input type="tel" required value={editAppt.client_phone} onChange={(e) => setEditAppt({ ...editAppt, client_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="grid grid-cols-2 gap-2"><input type="text" required value={editAppt.service_name} onChange={(e) => setEditAppt({ ...editAppt, service_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" /><input type="number" required value={editAppt.price} onChange={(e) => setEditAppt({ ...editAppt, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" /></div>
            <div className="grid grid-cols-2 gap-2"><input type="date" required value={editAppt.appt_date} onChange={(e) => setEditAppt({ ...editAppt, appt_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" /><input type="time" required value={editAppt.appt_time} onChange={(e) => setEditAppt({ ...editAppt, appt_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" /></div>
            <input type="text" placeholder="Not" value={editAppt.notes || ''} onChange={(e) => setEditAppt({ ...editAppt, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="flex gap-2"><button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Kaydet</button><button type="button" onClick={() => setEditAppt(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button></div>
          </form>
        </div>
      )}

      {editSvc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditSvc} className="max-w-sm w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold">Hizmeti Düzenle</h3>
            <input type="text" required value={editSvc.name} onChange={(e) => setEditSvc({ ...editSvc, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="grid grid-cols-2 gap-2"><input type="number" required min="0" value={editSvc.price} onChange={(e) => setEditSvc({ ...editSvc, price: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-xs" /><input type="number" required min="5" value={editSvc.duration_min} onChange={(e) => setEditSvc({ ...editSvc, duration_min: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-xs" /></div>
            <div className="flex gap-2"><button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Kaydet</button><button type="button" onClick={() => setEditSvc(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button></div>
          </form>
        </div>
      )}

      <nav className="md:hidden fixed bottom-4 left-4 right-4 z-40 glass-panel rounded-3xl p-2 flex justify-around shadow-2xl border border-white/10">
        {navItems.map((it) => {
          const I = it.icon
          const active = activeTab === it.id
          return (
            <button key={it.id} onClick={() => setActiveTab(it.id)} className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all ${active ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'}`}>
              <I className="w-4 h-4" />
              <span className="text-[9px] font-bold">{it.label.split(' ')[0]}</span>
            </button>
          )
        })}
      </nav>
      {updateBanner}
    </div>
  )
}