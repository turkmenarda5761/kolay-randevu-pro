import { useState, useEffect, useMemo } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import {
  Calendar, Clock, Check, MessageCircle, Trash2, LogOut, Plus, Scissors,
  Users, TrendingUp, AlertCircle, RotateCcw, Lock, RefreshCw, Share2,
  Download, CreditCard, Copy, Building2, MapPin, Search, Store, ArrowLeft,
  Moon, Sun, BarChart3, FileSpreadsheet, CheckCircle, Sparkles, Star, Heart,
  FileText, X, Palette, QrCode, Pencil
} from 'lucide-react'

const APP_VERSION = '2.2.0'
const ADMIN_WHATSAPP = '905546966057'
const CATEGORIES = ['Tümü', '❤️ Favoriler', 'Kuaför & Berber', 'Güzellik Merkezi', 'Klinik & Sağlık', 'Oto Bakım']
const DAY_LABELS = [
  { id: 1, short: 'Pzt' },
  { id: 2, short: 'Sal' },
  { id: 3, short: 'Çar' },
  { id: 4, short: 'Per' },
  { id: 5, short: 'Cum' },
  { id: 6, short: 'Cmt' },
  { id: 0, short: 'Paz' },
]

const THEMES = {
  indigo: {
    name: 'İndigo Pro',
    btn: 'bg-indigo-600 hover:bg-indigo-700',
    soft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    grad: 'from-indigo-600 via-violet-600 to-indigo-800',
    accent: 'text-indigo-600',
    bar: 'from-indigo-600 to-violet-500',
  },
  emerald: {
    name: 'Zümrüt Spa',
    btn: 'bg-emerald-600 hover:bg-emerald-700',
    soft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    grad: 'from-emerald-600 via-teal-600 to-slate-900',
    accent: 'text-emerald-600',
    bar: 'from-emerald-600 to-teal-500',
  },
  rose: {
    name: 'Lüks Güzellik',
    btn: 'bg-rose-600 hover:bg-rose-700',
    soft: 'bg-rose-50 text-rose-700 border-rose-200',
    grad: 'from-rose-600 via-fuchsia-600 to-slate-900',
    accent: 'text-rose-600',
    bar: 'from-rose-600 to-fuchsia-500',
  },
}

function BrandLogo({ size = 'md' }) {
  const box = size === 'lg' ? 'w-20 h-20 rounded-3xl' : 'w-10 h-10 rounded-xl'
  const icon = size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'
  return (
    <div className={`${box} bg-gradient-to-tr from-violet-600 via-indigo-600 to-amber-400 p-[2px] shadow-xl relative shrink-0`}>
      <div className="w-full h-full bg-slate-950 rounded-[inherit] flex items-center justify-center text-white relative overflow-hidden">
        <Scissors className={`${icon} -rotate-12 text-amber-400 relative z-10`} />
        <span className="absolute bottom-1 right-1.5 text-[9px] font-black tracking-widest text-indigo-300">PRO</span>
      </div>
    </div>
  )
}

function toISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getTodayISO() {
  return toISO(new Date())
}

function getTomorrowISO() {
  const n = new Date()
  n.setDate(n.getDate() + 1)
  return toISO(n)
}

function formatPhoneForWA(phone) {
  let d = String(phone).replace(/\D/g, '')
  if (d.startsWith('0')) d = '90' + d.slice(1)
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d
  return d
}

function isValidTRPhone(phone) {
  return /^905\d{9}$/.test(formatPhoneForWA(phone))
}

function formatDateTR(iso) {
  return iso ? iso.split('T')[0].split('-').reverse().join('.') : ''
}

function generateSlots(start = '09:00', end = '19:00') {
  const [sh, sm] = String(start || '09:00').split(':').map(Number)
  const [eh, em] = String(end || '19:00').split(':').map(Number)
  let cur = (sh || 9) * 60 + (sm || 0)
  const limit = (eh || 19) * 60 + (em || 0)
  const out = []
  while (cur <= limit && out.length < 48) {
    out.push(`${String(Math.floor(cur / 60)).padStart(2, '0')}:${String(cur % 60).padStart(2, '0')}`)
    cur += 30
  }
  return out
}

function isNewerVersion(latest, current) {
  if (!latest || !current) return false
  const a = String(latest).replace(/^v/, '').split('.').map(Number)
  const b = String(current).replace(/^v/, '').split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true
    if ((a[i] || 0) < (b[i] || 0)) return false
  }
  return false
}

export default function App() {
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('kr_theme') || 'indigo')
  const theme = THEMES[themeKey] || THEMES.indigo
  const [darkMode, setDarkMode] = useState(false)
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
  const [allReviews, setAllReviews] = useState([])
  const [loadingData, setLoadingData] = useState(false)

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

  // Randevu Form & Düzenleme
  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [serviceName, setServiceName] = useState('')
  const [price, setPrice] = useState('')
  const [apptDate, setApptDate] = useState(getTodayISO())
  const [apptTime, setApptTime] = useState('14:00')
  const [clientNote, setClientNote] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedDayPill, setSelectedDayPill] = useState('')
  const [editAppt, setEditAppt] = useState(null)

  // Hizmet Form & Düzenleme
  const [newSvcName, setNewSvcName] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('')
  const [newSvcDuration, setNewSvcDuration] = useState('30')
  const [editSvc, setEditSvc] = useState(null)

  // Müşteri Pazaryeri
  const [custTab, setCustTab] = useState('explore')
  const [marketBusinesses, setMarketBusinesses] = useState([])
  const [marketSearch, setMarketSearch] = useState('')
  const [marketCat, setMarketCat] = useState('Tümü')
  const [marketSort, setMarketSort] = useState('newest')
  const [selectedBiz, setSelectedBiz] = useState(null)
  const [myAppointments, setMyAppointments] = useState([])
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kr_favorites') || '[]') } catch { return [] }
  })

  // Yorum Modal
  const [reviewAppt, setReviewAppt] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  // Online Randevu Kartı
  const [pubBusiness, setPubBusiness] = useState(null)
  const [pubServices, setPubServices] = useState([])
  const [bookedSlots, setBookedSlots] = useState([])
  const [pubSelectedSvc, setPubSelectedSvc] = useState(null)
  const [pubName, setPubName] = useState('')
  const [pubPhone, setPubPhone] = useState('')
  const [pubDate, setPubDate] = useState(getTodayISO())
  const [pubTime, setPubTime] = useState('')
  const [pubNote, setPubNote] = useState('')
  const [pubCopiedIban, setPubCopiedIban] = useState(false)
  const [pubSuccess, setPubSuccess] = useState(false)

  function cycleTheme() {
    const keys = Object.keys(THEMES)
    const next = keys[(keys.indexOf(themeKey) + 1) % keys.length]
    setThemeKey(next)
    localStorage.setItem('kr_theme', next)
  }

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 1800)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getAppVersion().then((v) => setAppVersion(v)).catch(() => {})
      return window.electronAPI.onUpdateStatus((d) => setUpdateInfo(d))
    } else if (isConfigured) {
      supabase
        .from('app_versions')
        .select('*')
        .eq('platform', 'android')
        .maybeSingle()
        .then(({ data }) => {
          if (data && isNewerVersion(data.latest_version, APP_VERSION)) {
            setApkUpdate(data)
          }
        })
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
          await supabase.auth.setSession({
            access_token: p.get('access_token'),
            refresh_token: p.get('refresh_token'),
          })
          return
        }
      }

      const qs = url.split('?')[1]?.split('#')[0]
      if (qs) {
        const code = new URLSearchParams(qs).get('code')
        if (code) await supabase.auth.exchangeCodeForSession(code)
      }
    }).then((h) => { handle = h })

    return () => {
      if (handle) handle.remove()
    }
  }, [])

  useEffect(() => {
    if (isConfigured) {
      supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .then(({ data }) => setAllReviews(data || []))
        .catch(() => {})
    }
  }, [session])

  useEffect(() => {
    if (!isConfigured) { setLoadingAuth(false); return }
    if (publicUserId) { loadPublicBusiness(publicUserId); return }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoadingAuth(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [publicUserId])

  useEffect(() => {
    if (session?.user && !publicUserId) {
      detectRoleAndLoad(session.user)
    } else {
      setUserRole(null)
      setBusiness(null)
      setServices([])
      setAppointments([])
      setMarketBusinesses([])
      setMyAppointments([])
    }
  }, [session, publicUserId])

  useEffect(() => {
    const id = publicUserId || selectedBiz?.id
    if (id && pubDate) {
      supabase
        .rpc('get_booked_slots', { p_business_id: id, p_date: pubDate })
        .then(({ data }) => setBookedSlots((data || []).map((r) => r.appt_time)))
    }
  }, [publicUserId, selectedBiz, pubDate])

  function toggleFavorite(id) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      localStorage.setItem('kr_favorites', JSON.stringify(next))
      return next
    })
  }

  function getBizRating(bizId) {
    const list = allReviews.filter((r) => r.business_id === bizId)
    if (!list.length) return null
    const avg = list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length
    return { avg: Number(avg.toFixed(1)), count: list.length, list }
  }

  async function loadPublicBusiness(userId) {
    setLoadingAuth(true)
    try {
      const [{ data: biz }, { data: svcs }] = await Promise.all([
        supabase.from('businesses').select('*').eq('id', userId).maybeSingle(),
        supabase.from('services').select('*').eq('user_id', userId),
      ])
      setPubBusiness(biz)
      setPubServices(svcs || [])
    } finally {
      setLoadingAuth(false)
    }
  }

  async function detectRoleAndLoad(user) {
    setLoadingData(true)
    try {
      const pendingOAuthRole = localStorage.getItem('oauth_pending_role')
      localStorage.removeItem('oauth_pending_role')
      const expectedRole = localStorage.getItem('login_expected_role')
      localStorage.removeItem('login_expected_role')

      let { data: biz } = await supabase.from('businesses').select('*').eq('id', user.id).maybeSingle()
      const actualRole = (user.user_metadata?.role === 'business' || biz || pendingOAuthRole === 'business')
        ? 'business'
        : 'customer'

      if (expectedRole && expectedRole !== actualRole) {
        await supabase.auth.signOut()
        setAuthMsg({
          type: 'error',
          text: actualRole === 'business'
            ? 'Bu hesap bir İşletme hesabıdır! Lütfen "İşletme / Kuaför" sekmesinden giriş yapın.'
            : 'Bu hesap bir Müşteri hesabıdır! Lütfen "Müşteri Hesabı" sekmesinden giriş yapın.',
        })
        return
      }

      if (actualRole === 'business') {
        if (!biz) {
          const { data: inserted } = await supabase
            .from('businesses')
            .insert({
              id: user.id,
              business_name: user.user_metadata?.business_name || user.user_metadata?.full_name || 'İşletmem',
              phone: user.user_metadata?.phone || null,
            })
            .select()
            .single()
          biz = inserted
        }

        setUserRole('business')
        setBusiness(biz)
        setFormBizName(biz?.business_name || '')
        setFormCity(biz?.city || '')
        setFormCategory(biz?.category || 'Kuaför & Berber')
        setFormDesc(biz?.description || '')
        setFormPhone(biz?.phone || '')
        setFormIban(biz?.iban || '')
        setFormIbanName(biz?.iban_name || '')
        setFormDeposit(String(biz?.deposit_price ?? 150))
        setFormWorkStart(biz?.work_start || '09:00')
        setFormWorkEnd(biz?.work_end || '19:00')
        setFormClosedDays(Array.isArray(biz?.closed_days) ? biz.closed_days : [])

        if (checkSubscriptionValid(biz)) {
          const [{ data: svcData }, { data: apptData }] = await Promise.all([
            supabase.from('services').select('*').order('created_at', { ascending: false }),
            supabase.from('appointments').select('*').order('appt_date', { ascending: true }).order('appt_time', { ascending: true }),
          ])
          setServices(svcData || [])
          setAppointments(apptData || [])
        }
      } else {
        setUserRole('customer')
        await loadCustomerData(user)
      }
    } finally {
      setLoadingData(false)
    }
  }

  async function loadCustomerData(user) {
    setPubName(user.user_metadata?.full_name || user.email?.split('@')[0] || '')
    setPubPhone(user.user_metadata?.phone || '')
    const [{ data: bizList }, { data: myAppts }] = await Promise.all([
      supabase.from('businesses').select('*').order('created_at', { ascending: false }),
      supabase.from('appointments').select('*').eq('customer_id', user.id).order('appt_date', { ascending: false }),
    ])
    setMarketBusinesses(bizList || [])
    setMyAppointments(myAppts || [])
  }

  async function openShopForCustomer(biz) {
    setSelectedBiz(biz)
    setPubBusiness(biz)
    setPubSelectedSvc(null)
    setPubTime('')
    setPubSuccess(false)
    const { data: svcs } = await supabase.from('services').select('*').eq('user_id', biz.id)
    setPubServices(svcs || [])
  }

  function checkSubscriptionValid(biz) {
    return Boolean(biz?.is_active) && (!biz?.subscription_ends_at || new Date(biz.subscription_ends_at) > new Date())
  }

  async function handlePublicBooking(e) {
    e.preventDefault()
    const targetBizId = publicUserId || selectedBiz?.id
    if (!targetBizId || !pubSelectedSvc) { alert('Lütfen bir hizmet seçin.'); return }
    if (!pubTime) { alert('Lütfen uygun bir saat seçin.'); return }
    if (!isValidTRPhone(pubPhone)) {
      alert('Lütfen geçerli bir cep telefonu numarası girin! (Örn: 0555 123 45 67)')
      return
    }
    const { error } = await supabase.from('appointments').insert({
      user_id: targetBizId,
      customer_id: session?.user?.id || null,
      client_name: pubName.trim(),
      client_phone: pubPhone.trim(),
      service_name: pubSelectedSvc.name,
      price: pubSelectedSvc.price,
      appt_date: pubDate,
      appt_time: pubTime,
      notes: `${pubNote.trim() ? pubNote.trim() + ' | ' : ''}Kapora: ${pubBusiness?.deposit_price || 0} TL IBAN'a gönderildi bildirildi`,
      status: 'pending',
    })
    if (error) {
      if (error.code === '23505') {
        alert('Bu saat az önce başka bir müşteri tarafından alındı! Başka saat seçin.')
        setBookedSlots((p) => [...p, pubTime])
        setPubTime('')
      } else {
        alert('Hata: ' + error.message)
      }
    } else {
      setPubSuccess(true)
      setBookedSlots((p) => [...p, pubTime])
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
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        business_id: reviewAppt.user_id,
        customer_id: session.user.id,
        appointment_id: reviewAppt.id,
        customer_name: reviewAppt.client_name || session.user.email?.split('@')[0] || 'Müşteri',
        rating: reviewRating,
        comment: reviewComment.trim(),
      })
      .select()
      .single()
    if (error) {
      alert('Yorum gönderilemedi: ' + error.message)
    } else {
      setAllReviews((p) => [data, ...p])
      setReviewAppt(null)
      setReviewRating(5)
      setReviewComment('')
      alert('Değerlendirmeniz için teşekkürler!')
    }
  }

  async function handleAuth(e) {
    e.preventDefault()
    setAuthMsg({ type: '', text: '' })
    setAuthSubmitting(true)
    try {
      if (isRegister) {
        if (regPhone && !isValidTRPhone(regPhone)) {
          throw new Error('Lütfen geçerli bir cep telefonu numarası girin! (Örn: 0555 123 45 67)')
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role: authTab,
              phone: regPhone.trim(),
              business_name: authTab === 'business' ? (regBusinessName.trim() || 'İşletmem') : undefined,
            },
          },
        })
        if (error) throw error
        if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
          throw new Error('Bu e-posta adresiyle zaten bir hesap mevcut! Lütfen Giriş Yapın.')
        }
        if (data.user && !data.session) {
          setAuthMsg({ type: 'success', text: 'Kayıt başarılı! E-posta onay linkine tıklayıp giriş yapın.' })
          setIsRegister(false)
        }
      } else {
        localStorage.setItem('login_expected_role', authTab)
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          localStorage.removeItem('login_expected_role')
          throw error
        }
      }
    } catch (err) {
      const msg = err.message?.toLowerCase().includes('already registered')
        ? 'Bu e-posta adresiyle zaten bir hesap mevcut! Lütfen Giriş Yapın.'
        : (err.message || 'Bir hata oluştu.')
      setAuthMsg({ type: 'error', text: msg })
    } finally {
      setAuthSubmitting(false)
    }
  }

  async function handleGoogleLogin() {
    setAuthMsg({ type: '', text: '' })
    localStorage.setItem('oauth_pending_role', authTab)
    localStorage.setItem('login_expected_role', authTab)
    if (Capacitor.isNativePlatform()) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'com.kolayrandevu.pro://login-callback',
          skipBrowserRedirect: true,
        },
      })
      if (error) { setAuthMsg({ type: 'error', text: error.message }); return }
      if (data?.url) await Browser.open({ url: data.url })
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setAuthMsg({ type: 'error', text: error.message })
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!business) return
    const { data, error } = await supabase
      .from('businesses')
      .update({
        business_name: formBizName.trim(),
        city: formCity.trim(),
        category: formCategory,
        description: formDesc.trim(),
        phone: formPhone.trim(),
        iban: formIban.trim(),
        iban_name: formIbanName.trim(),
        deposit_price: Number(formDeposit) || 0,
        work_start: formWorkStart,
        work_end: formWorkEnd,
        closed_days: formClosedDays,
      })
      .eq('id', business.id)
      .select()
      .single()
    if (error) alert('Kaydedilemedi: ' + error.message)
    else if (data) {
      setBusiness(data)
      alert('İşletme profili, saatler ve IBAN bilgileri kaydedildi!')
    }
  }

  async function handleAddAppointment(e) {
    e.preventDefault()
    if (!isValidTRPhone(clientPhone)) {
      alert('Lütfen geçerli bir cep telefonu numarası girin! (Örn: 0555 123 45 67)')
      return
    }
    if (appointments.some((a) => a.appt_date === apptDate && a.appt_time === apptTime && a.status !== 'cancelled')) {
      alert(`${formatDateTR(apptDate)} saat ${apptTime} zaten dolu!`)
      return
    }
    const { data, error } = await supabase
      .from('appointments')
      .insert({
        user_id: session.user.id,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        service_name: serviceName.trim(),
        price: Number(price) || 0,
        appt_date: apptDate,
        appt_time: apptTime,
        notes: clientNote.trim(),
        status: 'pending',
      })
      .select()
      .single()
    if (error) { alert('Hata: ' + error.message); return }
    setAppointments((p) => [...p, data].sort((a, b) => (a.appt_date + a.appt_time).localeCompare(b.appt_date + b.appt_time)))
    setClientName('')
    setClientPhone('')
    setServiceName('')
    setPrice('')
    setClientNote('')
  }

  async function handleSaveEditAppt(e) {
    e.preventDefault()
    if (!editAppt) return
    const { data, error } = await supabase
      .from('appointments')
      .update({
        client_name: editAppt.client_name.trim(),
        client_phone: editAppt.client_phone.trim(),
        service_name: editAppt.service_name.trim(),
        price: Number(editAppt.price) || 0,
        appt_date: editAppt.appt_date,
        appt_time: editAppt.appt_time,
        notes: editAppt.notes || '',
      })
      .eq('id', editAppt.id)
      .select()
      .single()
    if (error) alert('Güncellenemedi: ' + error.message)
    else if (data) {
      setAppointments((p) => p.map((a) => (a.id === data.id ? data : a)).sort((a, b) => (a.appt_date + a.appt_time).localeCompare(b.appt_date + b.appt_time)))
      setEditAppt(null)
    }
  }

  async function updateApptStatus(appt, status) {
    const { data, error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', appt.id)
      .select()
      .single()
    if (!error && data) setAppointments((p) => p.map((a) => (a.id === appt.id ? data : a)))
  }

  async function deleteAppointment(id) {
    if (!confirm('Randevuyu tamamen silmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (!error) setAppointments((p) => p.filter((a) => a.id !== id))
  }

  async function handleAddService(e) {
    e.preventDefault()
    const { data, error } = await supabase
      .from('services')
      .insert({
        user_id: session.user.id,
        name: newSvcName.trim(),
        price: Number(newSvcPrice) || 0,
        duration_min: Number(newSvcDuration) || 30,
      })
      .select()
      .single()
    if (error) { alert('Hata: ' + error.message); return }
    setServices((p) => [data, ...p])
    setNewSvcName('')
    setNewSvcPrice('')
    setNewSvcDuration('30')
  }

  async function handleSaveEditSvc(e) {
    e.preventDefault()
    if (!editSvc) return
    const { data, error } = await supabase
      .from('services')
      .update({
        name: editSvc.name.trim(),
        price: Number(editSvc.price) || 0,
        duration_min: Number(editSvc.duration_min) || 30,
      })
      .eq('id', editSvc.id)
      .select()
      .single()
    if (error) alert('Güncellenemedi: ' + error.message)
    else if (data) {
      setServices((p) => p.map((s) => (s.id === data.id ? data : s)))
      setEditSvc(null)
    }
  }

  async function deleteService(id) {
    const { error } = await supabase.from('services').delete().eq('id', id)
    if (!error) setServices((p) => p.filter((s) => s.id !== id))
  }

  function exportAppointmentsCSV() {
    const headers = ['Müşteri', 'Telefon', 'Hizmet', 'Ücret (TL)', 'Tarih', 'Saat', 'Durum', 'Not']
    const rows = appointments.map((a) => [
      a.client_name,
      a.client_phone,
      a.service_name,
      a.price,
      formatDateTR(a.appt_date),
      a.appt_time,
      a.status === 'completed' ? 'Onaylandı' : a.status === 'cancelled' ? 'Gelmedi/İptal' : 'Bekliyor',
      a.notes || '',
    ])
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `randevular-${getTodayISO()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function sendWA(phone, msg) {
    window.open(`https://wa.me/${formatPhoneForWA(phone)}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function sendWhatsAppReminder(a) {
    sendWA(a.client_phone, `Merhaba ${a.client_name}, ${business?.business_name || 'İşletmemiz'} olarak ${formatDateTR(a.appt_date)} saat ${a.appt_time} '${a.service_name}' randevunuzu hatırlatmak isteriz.`)
  }

  function sendWhatsAppReceipt(a) {
    const msg = [
      `✅ *RANDEVU ONAY FİŞİ*`,
      `━━━━━━━━━━━━━━`,
      `🏪 İşletme: ${business?.business_name || 'İşletmemiz'}`,
      business?.city ? `📍 Konum: ${business.city}` : '',
      `👤 Müşteri: ${a.client_name}`,
      `✂️ Hizmet: ${a.service_name}`,
      `📅 Tarih: ${formatDateTR(a.appt_date)}`,
      `⏰ Saat: ${a.appt_time}`,
      `💰 Ücret: ${Number(a.price).toLocaleString('tr-TR')} ₺`,
      `━━━━━━━━━━━━━━`,
      `Sizi bekliyoruz!`,
    ].filter(Boolean).join('\n')
    sendWA(a.client_phone, msg)
  }

  function sendWhatsAppRecall(c) {
    sendWA(c.phone, `Merhaba ${c.name}, ${business?.business_name || 'İşletmemiz'} olarak sizi özledik! Bu haftaya özel randevu oluşturmak isterseniz bekleriz.`)
  }

  const today = getTodayISO()
  const tomorrow = getTomorrowISO()
  const bookingLink = session?.user ? `${window.location.origin}?randevu=${session.user.id}` : ''

  const stats = useMemo(() => {
    const svcCount = new Map()
    const svcRev = new Map()
    appointments.filter((a) => a.status !== 'cancelled').forEach((a) => {
      svcCount.set(a.service_name, (svcCount.get(a.service_name) || 0) + 1)
      if (a.status === 'completed') {
        svcRev.set(a.service_name, (svcRev.get(a.service_name) || 0) + Number(a.price || 0))
      }
    })
    let topService = '-'
    let tc = 0
    for (const [k, v] of svcCount.entries()) {
      if (v > tc) { tc = v; topService = k }
    }
    const revenue = appointments.filter((a) => a.status === 'completed').reduce((s, a) => s + Number(a.price || 0), 0)
    const serviceBreakdown = Array.from(svcRev.entries())
      .map(([name, total]) => ({ name, total, pct: revenue > 0 ? Math.round((total / revenue) * 100) : 0 }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)
    return {
      todayCount: appointments.filter((a) => a.appt_date === today && a.status !== 'cancelled').length,
      pendingCount: appointments.filter((a) => a.status === 'pending').length,
      revenue,
      topService,
      serviceBreakdown,
    }
  }, [appointments, today])

  const next7DaysPills = useMemo(() => {
    const list = []
    for (let i = 0; i < 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      const iso = toISO(d)
      const count = appointments.filter((a) => a.appt_date === iso && a.status !== 'cancelled').length
      const dayShort = DAY_LABELS.find((x) => x.id === d.getDay())?.short || ''
      list.push({
        iso,
        label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : `${String(d.getDate()).padStart(2, '0')} ${dayShort}`,
        count,
      })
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
      const d = new Date()
      d.setDate(d.getDate() - i)
      const iso = toISO(d)
      days.push({
        iso,
        label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`,
        total: appointments.filter((a) => a.appt_date === iso && a.status === 'completed').reduce((s, a) => s + Number(a.price || 0), 0),
      })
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
      if (!ex) {
        map.set(key, {
          key,
          name: a.client_name,
          phone: a.client_phone,
          lastDate: a.appt_date,
          visits: 1,
          noShows: a.status === 'cancelled' ? 1 : 0,
          totalSpent: a.status === 'completed' ? Number(a.price || 0) : 0,
        })
      } else {
        ex.visits += 1
        if (a.status === 'cancelled') ex.noShows += 1
        if (a.appt_date > ex.lastDate) ex.lastDate = a.appt_date
        if (a.status === 'completed') ex.totalSpent += Number(a.price || 0)
      }
    })
    return Array.from(map.values())
      .map((c) => ({ ...c, daysSince: Math.max(0, Math.floor((Date.now() - new Date(c.lastDate)) / 86400000)) }))
      .sort((a, b) => b.daysSince - a.daysSince)
  }, [appointments])

  const filteredMarket = useMemo(() => {
    const q = marketSearch.toLowerCase().trim()
    const list = marketBusinesses.filter((b) => {
      if (marketCat === '❤️ Favoriler' && !favorites.includes(b.id)) return false
      if (marketCat !== 'Tümü' && marketCat !== '❤️ Favoriler' && (b.category || 'Kuaför & Berber') !== marketCat) return false
      return !q || b.business_name.toLowerCase().includes(q) || (b.city || '').toLowerCase().includes(q)
    })
    if (marketSort === 'rating') {
      return [...list].sort((a, b) => (getBizRating(b.id)?.avg || 0) - (getBizRating(a.id)?.avg || 0))
    }
    return list
  }, [marketBusinesses, marketSearch, marketCat, marketSort, favorites, allReviews])

  const cardBg = darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
  const inputBg = darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900'
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500'

  const updateBanner = (updateInfo || apkUpdate) && (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
      {updateInfo ? (
        <>
          <div>
            <p className="text-xs font-bold text-indigo-300">
              {updateInfo.status === 'available'
                ? `Yeni Güncelleme (v${updateInfo.version})`
                : updateInfo.status === 'downloading'
                ? `İndiriliyor... %${Math.round(updateInfo.percent || 0)}`
                : 'Hazır! Yeniden başlatılıyor...'}
            </p>
            <p className="text-[11px] text-slate-300">Yeni özellikleri kullanmak için güncelleyin.</p>
          </div>
          {updateInfo.status === 'available' && (
            <button
              onClick={() => { setUpdateInfo({ ...updateInfo, status: 'downloading', percent: 0 }); window.electronAPI?.startDownload() }}
              className={`flex items-center gap-1.5 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 ${theme.btn}`}
            >
              <Download className="w-3.5 h-3.5" /> Güncelle
            </button>
          )}
        </>
      ) : (
        <>
          <div>
            <p className="text-xs font-bold text-amber-300">📱 Yeni APK Mevcut (v{apkUpdate.latest_version})</p>
            <p className="text-[11px] text-slate-300">{apkUpdate.release_notes || 'Yeni sürümü hemen indirin.'}</p>
          </div>
          <a href={apkUpdate.download_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">
            <Download className="w-3.5 h-3.5" /> İndir
          </a>
        </>
      )}
    </div>
  )

  function renderBookingCard(showBackBtn = false) {
    const bizRating = getBizRating(pubBusiness.id)
    const isDayClosed = Array.isArray(pubBusiness.closed_days) && pubBusiness.closed_days.includes(new Date(pubDate + 'T12:00:00').getDay())
    const slots = generateSlots(pubBusiness.work_start, pubBusiness.work_end)
    return (
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-5 mx-auto text-slate-800">
        {showBackBtn && (
          <button onClick={() => setSelectedBiz(null)} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-4 h-4" /> Tüm Salonlara Dön
          </button>
        )}
        <div className="text-center space-y-2 flex flex-col items-center">
          <BrandLogo size="lg" />
          <h1 className="text-2xl font-black text-slate-900 pt-1">{pubBusiness.business_name}</h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap justify-center">
            {pubBusiness.city && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pubBusiness.business_name + ' ' + pubBusiness.city)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-full font-semibold text-slate-700"
              >
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> {pubBusiness.city} (Harita)
              </a>
            )}
            {pubBusiness.phone && (
              <a
                href={`https://wa.me/${formatPhoneForWA(pubBusiness.phone)}?text=${encodeURIComponent(`Merhaba ${pubBusiness.business_name}, randevu hakkında bilgi almak istiyorum.`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full font-semibold text-emerald-700"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp'tan Sor
              </a>
            )}
            {bizRating && (
              <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {bizRating.avg} ({bizRating.count})
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">Saatler: {pubBusiness.work_start || '09:00'} – {pubBusiness.work_end || '19:00'}</p>
        </div>

        {pubSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center space-y-3">
            <Check className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="font-bold text-lg">Randevu Talebiniz Alındı!</h2>
            <p className="text-xs">Durumu "Randevularım" sekmesinden takip edebilirsiniz.</p>
            <button onClick={() => { setPubSuccess(false); setPubTime('') }} className="text-xs font-bold underline">Yeni Randevu Al</button>
          </div>
        ) : (
          <form onSubmit={handlePublicBooking} className="space-y-4">
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {pubServices.length === 0 ? (
                <p className="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">Henüz hizmet eklenmemiş.</p>
              ) : (
                pubServices.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setPubSelectedSvc(s)}
                    className={`p-3 rounded-2xl border text-xs flex justify-between cursor-pointer ${pubSelectedSvc?.id === s.id ? 'border-indigo-600 bg-indigo-50 font-bold' : 'border-slate-200'}`}
                  >
                    <span>{s.name} ({s.duration_min} dk)</span>
                    <span className={`font-bold ${theme.accent}`}>{Number(s.price).toLocaleString('tr-TR')} ₺</span>
                  </div>
                ))
              )}
            </div>
            <input type="date" required min={getTodayISO()} value={pubDate} onChange={(e) => { setPubDate(e.target.value); setPubTime('') }} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold" />
            {isDayClosed ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center text-xs font-bold text-rose-700">
                Bu işletme seçtiğiniz günde kapalıdır.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-50 rounded-2xl border border-slate-200">
                {slots.map((t) => {
                  const isB = bookedSlots.includes(t)
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={isB}
                      onClick={() => setPubTime(t)}
                      className={`py-1.5 rounded-xl text-xs font-bold ${isB ? 'bg-rose-50 text-rose-300 line-through' : pubTime === t ? `${theme.btn} text-white` : 'bg-white text-slate-700 border border-slate-200'}`}
                    >
                      {t}
                    </button>
                  )
                })}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required placeholder="Adınız Soyadınız" value={pubName} onChange={(e) => setPubName(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs" />
              <input type="tel" required placeholder="05XXXXXXXXX" value={pubPhone} onChange={(e) => setPubPhone(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <input type="text" placeholder="Not (İsteğe Bağlı)" value={pubNote} onChange={(e) => setPubNote(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs" />
            {pubBusiness?.iban && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-1.5 text-xs">
                <p className="font-bold text-amber-900 flex items-center gap-1.5"><CreditCard className="w-4 h-4" /> Kapora: {pubBusiness.deposit_price ?? 150} ₺</p>
                <div className="bg-white p-2 rounded-xl border border-amber-200 flex items-center justify-between gap-2">
                  <div className="overflow-hidden">
                    <p className="text-[10px] text-slate-400 font-bold">{pubBusiness.iban_name || pubBusiness.business_name}</p>
                    <p className="font-mono font-bold text-xs truncate">{pubBusiness.iban}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(pubBusiness.iban); setPubCopiedIban(true); setTimeout(() => setPubCopiedIban(false), 2000) }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold shrink-0"
                  >
                    {pubCopiedIban ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
              </div>
            )}
            <button disabled={isDayClosed} type="submit" className={`w-full disabled:opacity-40 text-white font-bold py-3 rounded-2xl text-sm shadow-lg ${theme.btn}`}>
              {pubBusiness?.iban ? 'Kaporayı Gönderdim, Onayla' : 'Randevuyu Onayla'}
            </button>
          </form>
        )}

        {bizRating && (
          <div className="pt-3 border-t border-slate-100 space-y-2 max-h-36 overflow-y-auto">
            <h3 className="text-xs font-bold text-slate-700">Müşteri Yorumları ({bizRating.count})</h3>
            {bizRating.list.slice(0, 5).map((r) => (
              <div key={r.id} className="bg-slate-50 p-2.5 rounded-xl text-xs">
                <div className="flex justify-between font-bold">
                  <span>{r.customer_name}</span>
                  <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                </div>
                {r.comment && <p className="text-slate-600 text-[11px]">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // SİNEMATİK LÜKS AÇILIŞ ANİMASYONU
  if (showSplash && !publicUserId) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white select-none relative overflow-hidden">
        <div className="absolute w-[520px] h-[520px] bg-indigo-600/20 rounded-full blur-3xl animate-pulse -top-36 -left-36" />
        <div className="absolute w-[520px] h-[520px] bg-amber-500/15 rounded-full blur-3xl animate-pulse -bottom-36 -right-36" />
        <div className="relative z-10 flex flex-col items-center space-y-6">
          <div className="relative flex items-center justify-center">
            <div className="w-28 h-28 rounded-full border border-indigo-400/30 animate-ping absolute" />
            <div className="w-24 h-24 rounded-full border border-amber-400/40 animate-pulse absolute" />
            <div className="relative animate-bounce"><BrandLogo size="lg" /></div>
          </div>
          <div className="text-center space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-white via-indigo-100 to-amber-200 bg-clip-text text-transparent">
              KolayRandevu Pro
            </h1>
            <p className="text-xs font-bold tracking-[0.25em] text-amber-400 uppercase flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Randevu & Güzellik Pazaryeri
            </p>
          </div>
          <div className="w-56 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 animate-pulse w-full" />
          </div>
          <span className="text-[10px] text-slate-500">Sürüm v{appVersion}</span>
        </div>
      </div>
    )
  }

  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-600 font-bold">İşletme bulunamadı.</div>
    return <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">{renderBookingCard(false)}</div>
  }

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AlertCircle className="w-5 h-5 mr-2 text-rose-500" />
        Supabase ayarlarını kontrol edin.
      </div>
    )
  }

  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-7 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5 flex flex-col items-center">
            <BrandLogo size="lg" />
            <h1 className="text-2xl font-black text-slate-900 pt-1">KolayRandevu Pro</h1>
          </div>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button type="button" onClick={() => { setAuthTab('customer'); setAuthMsg({ type: '', text: '' }) }} className={`py-2.5 rounded-xl text-xs font-bold ${authTab === 'customer' ? `bg-white ${theme.accent} shadow-sm` : 'text-slate-500'}`}>
              👤 Müşteri Hesabı
            </button>
            <button type="button" onClick={() => { setAuthTab('business'); setAuthMsg({ type: '', text: '' }) }} className={`py-2.5 rounded-xl text-xs font-bold ${authTab === 'business' ? `bg-white ${theme.accent} shadow-sm` : 'text-slate-500'}`}>
              ✂️ İşletme / Kuaför
            </button>
          </div>
          {!window.electronAPI && (
            <button type="button" onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl border border-slate-300 text-xs shadow-sm">
              <span className={`font-black ${theme.accent}`}>G</span>
              {authTab === 'customer' ? 'Google ile Müşteri Girişi' : 'Google ile İşletme Girişi'}
            </button>
          )}
          {authMsg.text && (
            <div className={`p-3 rounded-xl text-xs font-medium ${authMsg.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              {authMsg.text}
            </div>
          )}
          <form onSubmit={handleAuth} className="space-y-3">
            {isRegister && authTab === 'business' && (
              <input type="text" required placeholder="İşletme Adı" value={regBusinessName} onChange={(e) => setRegBusinessName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            )}
            {isRegister && (
              <input type="tel" required placeholder="05XX XXX XX XX" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            )}
            <input type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <input type="password" required minLength={6} placeholder="Şifre (en az 6 karakter)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" disabled={authSubmitting} className={`w-full text-white font-semibold py-2.5 rounded-xl text-sm ${theme.btn}`}>
              {authSubmitting ? 'İşleniyor...' : isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>
          <p className="text-center text-xs text-slate-500">
            {isRegister ? 'Hesabınız var mı?' : 'Hesabınız yok mu?'}{' '}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setAuthMsg({ type: '', text: '' }) }} className={`${theme.accent} font-semibold hover:underline`}>
              {isRegister ? 'Giriş Yap' : 'Kayıt Ol'}
            </button>
          </p>
        </div>
        {updateBanner}
      </div>
    )
  }

  // MÜŞTERİ PAZARYERİ
  if (userRole === 'customer') {
    return (
      <div className={`min-h-screen transition-colors ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
        <header className={`border-b sticky top-0 z-10 shadow-sm ${cardBg}`}>
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="md" />
              <div>
                <h1 className="text-sm font-black">KolayRandevu Keşfet</h1>
                <p className={`text-[11px] ${mutedText}`}>{session.user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={cycleTheme} className="p-2 rounded-xl border border-slate-300/30"><Palette className="w-4 h-4" /></button>
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-xl border border-slate-300/30">
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-xl text-rose-500"><LogOut className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="max-w-5xl mx-auto px-4 flex gap-2 border-t border-slate-200/20 pt-1">
            <button onClick={() => { setCustTab('explore'); setSelectedBiz(null) }} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 ${custTab === 'explore' ? `border-indigo-500 ${theme.accent}` : `border-transparent ${mutedText}`}`}>
              <Store className="w-4 h-4" /> Salonlar ({marketBusinesses.length})
            </button>
            <button onClick={() => { setCustTab('my_appts'); setSelectedBiz(null) }} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 ${custTab === 'my_appts' ? `border-indigo-500 ${theme.accent}` : `border-transparent ${mutedText}`}`}>
              <Calendar className="w-4 h-4" /> Randevularım ({myAppointments.length})
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-6 pb-20">
          {custTab === 'explore' && (selectedBiz ? renderBookingCard(true) : (
            <div className="space-y-5">
              <div className={`bg-gradient-to-r ${theme.grad} rounded-3xl p-6 text-white shadow-xl`}>
                <h2 className="text-xl font-black">Şehrindeki En İyi Salonları Keşfet</h2>
                <p className="text-xs text-white/80 mt-1">Canlı boş saatleri gör, puanları incele, beklemeden randevu al.</p>
              </div>
              <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input type="text" placeholder="Kuaför veya şehir ara..." value={marketSearch} onChange={(e) => setMarketSearch(e.target.value)} className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  </div>
                  <select value={marketSort} onChange={(e) => setMarketSort(e.target.value)} className={`px-3 py-2 rounded-xl border text-xs font-bold ${inputBg}`}>
                    <option value="newest">En Yeniler</option>
                    <option value="rating">⭐ En Yüksek Puanlılar</option>
                  </select>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {CATEGORIES.map((c) => (
                    <button key={c} onClick={() => setMarketCat(c)} className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${marketCat === c ? `${theme.btn} text-white` : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMarket.map((b) => {
                  const isFav = favorites.includes(b.id)
                  const rating = getBizRating(b.id)
                  return (
                    <div key={b.id} className={`rounded-3xl border overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col justify-between ${cardBg}`}>
                      <div className={`h-16 bg-gradient-to-r ${theme.grad} p-3 flex items-start justify-between`}>
                        <span className="text-[10px] font-bold bg-white/95 text-slate-800 px-2.5 py-0.5 rounded-full">{b.category || 'Kuaför & Berber'}</span>
                        <button onClick={() => toggleFavorite(b.id)} className="p-1.5 rounded-full bg-white/90">
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
                        </button>
                      </div>
                      <div className="p-4 -mt-7 space-y-3">
                        <BrandLogo size="md" />
                        <div>
                          <div className="flex justify-between items-center">
                            <h2 className="font-black text-base truncate">{b.business_name}</h2>
                            {rating && <span className="text-[11px] font-bold text-amber-500">★ {rating.avg}</span>}
                          </div>
                          {b.city && <p className={`text-xs flex items-center gap-1 ${mutedText}`}><MapPin className="w-3 h-3 text-rose-500" /> {b.city}</p>}
                        </div>
                        {b.description && <p className={`text-xs line-clamp-2 ${mutedText}`}>{b.description}</p>}
                        <div className="flex justify-between text-xs pt-2 border-t border-slate-200/20">
                          <span className={mutedText}>Kapora:</span>
                          <span className="font-bold text-amber-600">{b.iban ? `${b.deposit_price ?? 150} ₺` : 'Ön Ödemesiz'}</span>
                        </div>
                        <button onClick={() => openShopForCustomer(b)} className={`w-full text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>
                          Müsait Saatleri Gör
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {custTab === 'my_appts' && (
            <div className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
              <h2 className="font-bold">Aldığım Randevular</h2>
              {myAppointments.length === 0 ? (
                <p className={`text-xs ${mutedText}`}>Henüz randevunuz yok.</p>
              ) : (
                myAppointments.map((a) => {
                  const shop = marketBusinesses.find((b) => b.id === a.user_id)
                  const isDone = a.status === 'completed'
                  const reviewed = allReviews.some((r) => r.appointment_id === a.id)
                  return (
                    <div key={a.id} className="p-4 rounded-2xl border border-slate-200/40 flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <p className="font-bold text-sm">
                          {shop?.business_name || 'İşletme'}
                          <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${isDone ? 'bg-emerald-500/20 text-emerald-500' : a.status === 'cancelled' ? 'bg-rose-500/20 text-rose-500' : 'bg-amber-500/20 text-amber-500'}`}>
                            {isDone ? 'Onaylandı' : a.status === 'cancelled' ? 'İptal/Gelmedi' : 'Bekliyor'}
                          </span>
                        </p>
                        <p className={`text-xs ${mutedText}`}>{formatDateTR(a.appt_date)} {a.appt_time} • {a.service_name} • {Number(a.price).toLocaleString('tr-TR')} ₺</p>
                      </div>
                      <div className="flex gap-2">
                        {a.status === 'pending' && (
                          <button onClick={() => handleCancelCustomerAppointment(a.id)} className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-500 text-xs font-bold">
                            İptal Et
                          </button>
                        )}
                        {isDone && !reviewed && (
                          <button onClick={() => setReviewAppt(a)} className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-900 text-xs font-bold">
                            ⭐ Puan Ver
                          </button>
                        )}
                        {reviewed && (
                          <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" /> Puanlandı
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </main>

        {reviewAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="max-w-sm w-full bg-white text-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="font-bold">Hizmeti Değerlendirin</h3>
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setReviewRating(n)}>
                      <Star className={`w-8 h-8 ${n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
                <textarea rows={3} placeholder="Yorumunuz..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="w-full p-3 rounded-xl border text-xs" />
                <div className="flex gap-2">
                  <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Gönder</button>
                  <button type="button" onClick={() => setReviewAppt(null)} className="px-4 bg-slate-100 rounded-xl text-xs">Vazgeç</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {updateBanner}
      </div>
    )
  }

  // İŞLETME ONAY KİLİDİ
  if (business && !checkSubscriptionValid(business)) {
    const waText = `Merhaba, KolayRandevu Pro aktivasyonu için yazıyorum. İşletme: ${business.business_name}, E-posta: ${session.user.email}`
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border shadow-xl p-8 text-center space-y-4">
          <Lock className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold">{business.is_active ? 'Abonelik Süresi Doldu' : 'Onay Bekliyor'}</h1>
          <a href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 rounded-xl text-sm">
            <MessageCircle className="w-4 h-4" /> WhatsApp Aktivasyon
          </a>
          <button onClick={() => detectRoleAndLoad(session.user)} className="w-full bg-indigo-50 text-indigo-700 font-semibold py-2.5 rounded-xl text-xs flex justify-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Kontrol Et
          </button>
          <button onClick={() => supabase.auth.signOut()} className="text-xs text-slate-500">Çıkış Yap</button>
        </div>
        {updateBanner}
      </div>
    )
  }

  const navItems = [
    { id: 'overview', label: 'Genel Bakış', icon: BarChart3 },
    { id: 'appointments', label: 'Randevular', icon: Calendar },
    { id: 'services', label: `Hizmetler (${services.length})`, icon: Scissors },
    { id: 'recall', label: `Geri Çağırma (${customersSummary.length})`, icon: Users },
    { id: 'settings', label: 'Profil & Saatler', icon: Building2 },
  ]

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      <aside className={`hidden md:flex w-64 shrink-0 flex-col justify-between border-r p-5 sticky top-0 h-screen ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div className="overflow-hidden">
              <h1 className="text-sm font-black truncate">{business?.business_name}</h1>
              <p className={`text-[11px] truncate ${mutedText}`}>{session.user.email}</p>
            </div>
          </div>
          <nav className="space-y-1.5">
            {navItems.map((it) => {
              const I = it.icon
              return (
                <button key={it.id} onClick={() => setActiveTab(it.id)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${activeTab === it.id ? `${theme.btn} text-white shadow-md` : mutedText}`}>
                  <I className="w-4 h-4" />
                  {it.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-200/20">
          <button onClick={() => setQrModal(true)} className={`w-full py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 ${theme.btn}`}>
            <QrCode className="w-3.5 h-3.5" /> Müşteri QR Kodu
          </button>
          <button onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı:\n' + bookingLink) }} className={`w-full py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${theme.soft}`}>
            <Share2 className="w-3.5 h-3.5" /> Linki Kopyala
          </button>
          <button onClick={cycleTheme} className="w-full py-2 rounded-xl border border-slate-300/30 text-xs font-semibold flex items-center justify-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> {theme.name}
          </button>
          <div className="flex gap-2">
            <button onClick={() => setDarkMode(!darkMode)} className="flex-1 py-2 rounded-xl border border-slate-300/30 text-xs flex justify-center gap-1">
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Açık' : 'Koyu'}
            </button>
            <button onClick={() => supabase.auth.signOut()} className="flex-1 py-2 rounded-xl border border-rose-300/40 text-rose-500 text-xs flex justify-center gap-1">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
          <p className={`text-[10px] text-center ${mutedText}`}>v{appVersion}</p>
        </div>
      </aside>

      <header className={`md:hidden border-b p-3 flex items-center justify-between sticky top-0 z-10 ${cardBg}`}>
        <div className="flex items-center gap-2">
          <BrandLogo size="md" />
          <span className="font-black text-sm">{business?.business_name}</span>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => setQrModal(true)} className="p-2 rounded-lg border border-slate-300/30"><QrCode className="w-4 h-4" /></button>
          <button onClick={cycleTheme} className="p-2 rounded-lg border border-slate-300/30"><Palette className="w-4 h-4" /></button>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg border border-slate-300/30">{darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}</button>
          <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-lg text-rose-500"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-8 max-w-6xl mx-auto w-full space-y-6 pb-24 md:pb-8">
        {loadingData && <p className="text-xs opacity-60">Senkronize ediliyor...</p>}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="text-xl font-black">Genel Bakış & Raporlar</h2>
              <button onClick={exportAppointmentsCSV} className="flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl">
                <FileSpreadsheet className="w-4 h-4" /> Excel (CSV) İndir
              </button>
            </div>

            {nextUpcomingAppt && (
              <div className={`bg-gradient-to-r ${theme.grad} text-white p-5 rounded-3xl shadow-lg flex flex-wrap justify-between items-center gap-3`}>
                <div>
                  <span className="text-[10px] font-bold uppercase bg-white/20 px-2.5 py-0.5 rounded-full">⏰ Sıradaki Randevun</span>
                  <h3 className="text-lg font-black mt-1">{nextUpcomingAppt.client_name} • {nextUpcomingAppt.service_name}</h3>
                  <p className="text-xs text-white/85">{formatDateTR(nextUpcomingAppt.appt_date)} — {nextUpcomingAppt.appt_time} • {Number(nextUpcomingAppt.price).toLocaleString('tr-TR')} ₺</p>
                </div>
                <button onClick={() => sendWhatsAppReminder(nextUpcomingAppt)} className="bg-white text-slate-900 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-emerald-600" /> Hatırlat
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className={`text-xs ${mutedText}`}>Bugün</p><p className="text-3xl font-black mt-1">{stats.todayCount}</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className={`text-xs ${mutedText}`}>Bekleyen</p><p className="text-3xl font-black text-amber-500 mt-1">{stats.pendingCount}</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className={`text-xs ${mutedText}`}>Toplam Ciro</p><p className="text-3xl font-black text-emerald-500 mt-1">{stats.revenue.toLocaleString('tr-TR')} ₺</p></div>
              <div className={`p-5 rounded-2xl border ${cardBg}`}><p className={`text-xs ${mutedText}`}>En Popüler</p><p className={`text-lg font-black mt-2 truncate ${theme.accent}`}>{stats.topService}</p></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-bold flex items-center gap-2"><TrendingUp className={`w-4 h-4 ${theme.accent}`} /> Son 7 Günlük Kazanç</h3>
                <div className="grid grid-cols-7 gap-2 items-end h-40">
                  {last7DaysChart.map((d) => (
                    <div key={d.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[10px] font-bold opacity-70">{d.total > 0 ? `${d.total}₺` : ''}</span>
                      <div className="w-full max-w-[38px] bg-slate-500/15 rounded-xl h-24 flex items-end overflow-hidden">
                        <div style={{ height: `${Math.max(d.pct, d.total > 0 ? 12 : 4)}%` }} className={`w-full bg-gradient-to-t ${theme.bar} rounded-xl`} />
                      </div>
                      <span className={`text-[10px] ${mutedText}`}>{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-bold flex items-center gap-2"><Scissors className={`w-4 h-4 ${theme.accent}`} /> Hizmet Bazlı Gelir Dağılımı</h3>
                {stats.serviceBreakdown.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>Onaylanan işlem oldukça burada görünecek.</p>
                ) : (
                  <div className="space-y-3">
                    {stats.serviceBreakdown.map((item) => (
                      <div key={item.name} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{item.name}</span>
                          <span>{item.total.toLocaleString('tr-TR')} ₺ (%{item.pct})</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-500/15 rounded-full overflow-hidden">
                          <div style={{ width: `${item.pct}%` }} className={`h-full bg-gradient-to-r ${theme.bar} rounded-full`} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="space-y-5">
            {/* 7 GÜNLÜK MİNİ TAKVİM ŞERİDİ */}
            <div className={`p-3 rounded-2xl border flex gap-2 overflow-x-auto ${cardBg}`}>
              <button
                onClick={() => setSelectedDayPill('')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${selectedDayPill === '' ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}
              >
                Tüm Günler
              </button>
              {next7DaysPills.map((d) => (
                <button
                  key={d.iso}
                  onClick={() => setSelectedDayPill(d.iso)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 ${selectedDayPill === d.iso ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}
                >
                  <span>{d.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px]">{d.count}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className={`lg:col-span-4 p-5 rounded-3xl border ${cardBg}`}>
                <h2 className="font-bold mb-4">Yeni Randevu Ekle</h2>
                <form onSubmit={handleAddAppointment} className="space-y-3">
                  {services.length > 0 && (
                    <select defaultValue="" onChange={(e) => { const s = services.find((x) => x.id === e.target.value); if (s) { setServiceName(s.name); setPrice(String(s.price)) } }} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`}>
                      <option value="">-- Hizmet Seç --</option>
                      {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.price} ₺)</option>)}
                    </select>
                  )}
                  <input type="text" required placeholder="Müşteri Adı" value={clientName} onChange={(e) => setClientName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <input type="tel" required placeholder="05XXXXXXXXX" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required placeholder="İşlem" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                    <input type="number" required min="0" placeholder="Ücret (₺)" value={price} onChange={(e) => setPrice(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                    <input type="time" required value={apptTime} onChange={(e) => setApptTime(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30'].map((t) => (
                      <button key={t} type="button" onClick={() => setApptTime(t)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${apptTime === t ? `${theme.btn} text-white border-transparent` : 'border-slate-300/30'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <input type="text" placeholder="Not (İsteğe bağlı)" value={clientNote} onChange={(e) => setClientNote(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                  <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-xl text-xs flex justify-center gap-1 ${theme.btn}`}>
                    <Plus className="w-4 h-4" /> Kaydet
                  </button>
                </form>
              </section>

              <section className={`lg:col-span-8 p-5 rounded-3xl border space-y-4 ${cardBg}`}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="font-bold">Randevu Listesi</h2>
                  <input type="text" placeholder="Ara..." value={search} onChange={(e) => setSearch(e.target.value)} className={`px-3 py-1.5 rounded-lg border text-xs ${inputBg}`} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[['all', 'Tümü'], ['today', 'Bugün'], ['tomorrow', 'Yarın'], ['pending', 'Bekleyen'], ['completed', 'Onaylı'], ['cancelled', 'Gelmedi']].map(([k, l]) => (
                    <button key={k} onClick={() => setFilterStatus(k)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filterStatus === k ? `${theme.btn} text-white` : 'bg-slate-500/10'}`}>
                      {l}
                    </button>
                  ))}
                </div>
                <div className="space-y-3">
                  {filteredAppointments.length === 0 ? (
                    <p className={`text-center py-8 text-xs ${mutedText}`}>Randevu yok.</p>
                  ) : (
                    filteredAppointments.map((a) => {
                      const isDone = a.status === 'completed'
                      const isCan = a.status === 'cancelled'
                      return (
                        <div key={a.id} className="p-4 rounded-2xl border border-slate-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <p className={`font-bold ${isDone || isCan ? 'line-through opacity-60' : ''}`}>
                              {a.client_name}
                              <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${isDone ? 'bg-emerald-500/20 text-emerald-500' : isCan ? 'bg-rose-500/20 text-rose-500' : 'bg-amber-500/20 text-amber-500'}`}>
                                {isDone ? 'Onaylandı' : isCan ? 'Gelmedi' : 'Bekliyor'}
                              </span>
                            </p>
                            <p className={`text-xs ${mutedText}`}>
                              {formatDateTR(a.appt_date)} • {a.appt_time} • {a.service_name} • <span className="font-bold text-emerald-500">{Number(a.price).toLocaleString('tr-TR')} ₺</span> • {a.client_phone}
                            </p>
                            {a.notes && <p className="text-[11px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg inline-block">Not: {a.notes}</p>}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button onClick={() => sendWhatsAppReceipt(a)} className={`px-2.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1 ${theme.btn}`}><FileText className="w-3.5 h-3.5" /> Fiş</button>
                            <button onClick={() => sendWhatsAppReminder(a)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> Hatırlat</button>
                            <button onClick={() => setEditAppt({ ...a })} className="p-1.5 rounded-lg border border-slate-300/40" title="Düzenle"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => updateApptStatus(a, isDone ? 'pending' : 'completed')} className="px-2.5 py-1.5 rounded-lg border border-slate-300/40 text-xs font-bold flex items-center gap-1">
                              {isDone ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />} {isDone ? 'Geri' : 'Onayla'}
                            </button>
                            {a.status === 'pending' && (
                              <button onClick={() => updateApptStatus(a, 'cancelled')} className="px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-600 text-xs font-bold flex items-center gap-1">
                                <X className="w-3.5 h-3.5" /> Gelmedi
                              </button>
                            )}
                            <button onClick={() => deleteAppointment(a.id)} className="p-1.5 text-rose-500"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleAddService} className={`lg:col-span-4 p-5 rounded-3xl border space-y-3 ${cardBg}`}>
              <h2 className="font-bold">Yeni Hizmet Ekle</h2>
              <input type="text" required placeholder="Hizmet Adı" value={newSvcName} onChange={(e) => setNewSvcName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" required min="0" placeholder="Fiyat (₺)" value={newSvcPrice} onChange={(e) => setNewSvcPrice(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                <input type="number" required min="5" placeholder="Süre (dk)" value={newSvcDuration} onChange={(e) => setNewSvcDuration(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
              </div>
              <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>+ Kaydet</button>
            </form>
            <div className={`lg:col-span-8 p-5 rounded-3xl border grid grid-cols-1 sm:grid-cols-2 gap-3 ${cardBg}`}>
              {services.length === 0 ? <p className={`text-xs ${mutedText}`}>Henüz hizmet yok.</p> : services.map((s) => (
                <div key={s.id} className="p-4 rounded-2xl border border-slate-200/40 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className={`text-xs ${mutedText}`}>{Number(s.price).toLocaleString('tr-TR')} ₺ • {s.duration_min} dk</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditSvc({ ...s })} className="p-1.5 opacity-70 hover:opacity-100"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => deleteService(s.id)} className="text-rose-500 p-1.5"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'recall' && (
          <section className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="font-bold">Müşteri Geri Çağırma & Güvenilirlik</h2>
            {customersSummary.length === 0 ? <p className={`text-xs ${mutedText}`}>Henüz müşteri yok.</p> : customersSummary.map((c) => (
              <div key={c.key} className="p-4 rounded-2xl border border-slate-200/40 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <p className="font-bold">
                    {c.name}
                    <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${c.daysSince >= 30 ? 'bg-rose-500/20 text-rose-500' : 'bg-indigo-500/15 text-indigo-400'}`}>
                      {c.daysSince === 0 ? 'Bugün' : `${c.daysSince} gün`}
                    </span>
                    {c.noShows > 0 && (
                      <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 font-bold">
                        ⚠️ {c.noShows} gelmedi
                      </span>
                    )}
                  </p>
                  <p className={`text-xs ${mutedText}`}>{c.phone} • {c.visits} ziyaret • {c.totalSpent.toLocaleString('tr-TR')} ₺</p>
                </div>
                <button onClick={() => sendWhatsAppRecall(c)} className={`px-3 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1 ${theme.btn}`}>
                  <MessageCircle className="w-3.5 h-3.5" /> Davet Et
                </button>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className={`max-w-xl p-6 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="font-bold flex items-center gap-2"><Building2 className={`w-5 h-5 ${theme.accent}`} /> İşletme Vitrin, Saatler & IBAN</h2>
            <input type="text" required placeholder="İşletme Adı" value={formBizName} onChange={(e) => setFormBizName(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="İl / İlçe" value={formCity} onChange={(e) => setFormCity(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
              <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`}>
                {CATEGORIES.filter((c) => c !== 'Tümü' && c !== '❤️ Favoriler').map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="tel" placeholder="WhatsApp Tel (05XX...)" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
              <input type="text" placeholder="Kısa Tanıtım" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={`text-[10px] ${mutedText}`}>Açılış</label><input type="time" value={formWorkStart} onChange={(e) => setFormWorkStart(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} /></div>
              <div><label className={`text-[10px] ${mutedText}`}>Kapanış</label><input type="time" value={formWorkEnd} onChange={(e) => setFormWorkEnd(e.target.value)} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} /></div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DAY_LABELS.map((d) => (
                <button key={d.id} type="button" onClick={() => setFormClosedDays((p) => p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id])} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${formClosedDays.includes(d.id) ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300/40'}`}>
                  {d.short}{formClosedDays.includes(d.id) ? ' ✕' : ''}
                </button>
              ))}
            </div>
            <input type="text" placeholder="IBAN Hesap Sahibi" value={formIbanName} onChange={(e) => setFormIbanName(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <input type="text" placeholder="IBAN (TR...)" value={formIban} onChange={(e) => setFormIban(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs font-mono ${inputBg}`} />
            <input type="number" min="0" placeholder="Kapora (₺)" value={formDeposit} onChange={(e) => setFormDeposit(e.target.value)} className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputBg}`} />
            <button type="submit" className={`w-full text-white font-bold py-3 rounded-xl text-xs ${theme.btn}`}>Ayarları Kaydet</button>
          </form>
        )}
      </main>

      {/* QR KOD MODALI */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white text-slate-900 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <h3 className="text-lg font-black">{business?.business_name}</h3>
            <p className="text-xs text-slate-500">Bu QR kodu yazdırıp dükkan aynanıza veya camınıza yapıştırın; müşterileriniz kamerayı okutup anında randevu alsın!</p>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(bookingLink)}`}
              alt="Online Randevu QR Kodu"
              className="mx-auto rounded-2xl border border-slate-200 p-2 bg-white"
            />
            <div className="flex gap-2">
              <button onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı!') }} className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Linki Kopyala</button>
              <button onClick={() => setQrModal(false)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Kapat</button>
            </div>
          </div>
        </div>
      )}

      {/* RANDEVU DÜZENLE MODALI */}
      {editAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditAppt} className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold">Randevuyu Düzenle</h3>
            <input type="text" required value={editAppt.client_name} onChange={(e) => setEditAppt({ ...editAppt, client_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <input type="tel" required value={editAppt.client_phone} onChange={(e) => setEditAppt({ ...editAppt, client_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={editAppt.service_name} onChange={(e) => setEditAppt({ ...editAppt, service_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <input type="number" required value={editAppt.price} onChange={(e) => setEditAppt({ ...editAppt, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" required value={editAppt.appt_date} onChange={(e) => setEditAppt({ ...editAppt, appt_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <input type="time" required value={editAppt.appt_time} onChange={(e) => setEditAppt({ ...editAppt, appt_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <input type="text" placeholder="Not" value={editAppt.notes || ''} onChange={(e) => setEditAppt({ ...editAppt, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="flex gap-2">
              <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Kaydet</button>
              <button type="button" onClick={() => setEditAppt(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button>
            </div>
          </form>
        </div>
      )}

      {/* HİZMET DÜZENLE MODALI */}
      {editSvc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditSvc} className="max-w-sm w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold">Hizmeti Düzenle</h3>
            <input type="text" required value={editSvc.name} onChange={(e) => setEditSvc({ ...editSvc, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required min="0" value={editSvc.price} onChange={(e) => setEditSvc({ ...editSvc, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <input type="number" required min="5" value={editSvc.duration_min} onChange={(e) => setEditSvc({ ...editSvc, duration_min: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Kaydet</button>
              <button type="button" onClick={() => setEditSvc(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button>
            </div>
          </form>
        </div>
      )}

      <nav className={`md:hidden fixed bottom-0 left-0 right-0 border-t flex justify-around py-2 z-20 ${cardBg}`}>
        {navItems.map((it) => {
          const I = it.icon
          return (
            <button key={it.id} onClick={() => setActiveTab(it.id)} className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${activeTab === it.id ? theme.accent : mutedText}`}>
              <I className="w-4 h-4" />
              {it.label.split(' ')[0]}
            </button>
          )
        })}
      </nav>
      {updateBanner}
    </div>
  )
}