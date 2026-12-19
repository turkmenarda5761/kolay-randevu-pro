import { useState, useEffect, useMemo } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import {
  Calendar, Clock, Check, MessageCircle, Trash2, LogOut,
  Plus, Scissors, Users, TrendingUp, AlertCircle,
  RotateCcw, Lock, RefreshCw, Share2, Download,
  CreditCard, Copy, Building2, MapPin, Search, Store, ArrowLeft,
  Moon, Sun, BarChart3, FileSpreadsheet, CheckCircle, Sparkles,
  Star, Heart, FileText
} from 'lucide-react'

const APP_VERSION = '2.0.0'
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

function BrandLogo({ size = 'md' }) {
  const box = size === 'lg' ? 'w-20 h-20 rounded-3xl' : 'w-10 h-10 rounded-xl'
  const icon = size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'
  return (
    <div className={`${box} bg-gradient-to-tr from-violet-600 via-indigo-600 to-amber-400 p-[2px] shadow-xl shadow-indigo-500/25 relative shrink-0`}>
      <div className="w-full h-full bg-slate-950 rounded-[inherit] flex items-center justify-center text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/25 to-transparent" />
        <Scissors className={`${icon} -rotate-12 text-amber-400 relative z-10`} />
        <span className="absolute bottom-1 right-1.5 text-[9px] font-black tracking-widest text-indigo-300">PRO</span>
      </div>
    </div>
  )
}

function getTodayISO() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function getTomorrowISO() {
  const now = new Date()
  now.setDate(now.getDate() + 1)
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function formatPhoneForWA(phone) {
  let digits = String(phone).replace(/\D/g, '')
  if (digits.startsWith('0')) digits = '90' + digits.slice(1)
  else if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits
  return digits
}

function isValidTRPhone(phone) {
  return /^905\d{9}$/.test(formatPhoneForWA(phone))
}

function formatDateTR(iso) {
  if (!iso) return ''
  return iso.split('T')[0].split('-').reverse().join('.')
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
    const na = a[i] || 0
    const nb = b[i] || 0
    if (na > nb) return true
    if (na < nb) return false
  }
  return false
}

export default function App() {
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

  const urlParams = new URLSearchParams(window.location.search)
  const publicUserId = urlParams.get('randevu')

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
  const [formIban, setFormIban] = useState('')
  const [formIbanName, setFormIbanName] = useState('')
  const [formDeposit, setFormDeposit] = useState('150')
  const [formWorkStart, setFormWorkStart] = useState('09:00')
  const [formWorkEnd, setFormWorkEnd] = useState('19:00')
  const [formClosedDays, setFormClosedDays] = useState([])

  const [appVersion, setAppVersion] = useState(APP_VERSION)
  const [updateInfo, setUpdateInfo] = useState(null)
  const [apkUpdate, setApkUpdate] = useState(null)

  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [serviceName, setServiceName] = useState('')
  const [price, setPrice] = useState('')
  const [apptDate, setApptDate] = useState(getTodayISO())
  const [apptTime, setApptTime] = useState('14:00')
  const [clientNote, setClientNote] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  const [newSvcName, setNewSvcName] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('')
  const [newSvcDuration, setNewSvcDuration] = useState('30')

  const [custTab, setCustTab] = useState('explore')
  const [marketBusinesses, setMarketBusinesses] = useState([])
  const [marketSearch, setMarketSearch] = useState('')
  const [marketCat, setMarketCat] = useState('Tümü')
  const [selectedBiz, setSelectedBiz] = useState(null)
  const [myAppointments, setMyAppointments] = useState([])
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kr_favorites') || '[]') } catch { return [] }
  })

  const [reviewAppt, setReviewAppt] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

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

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1800)
    return () => clearTimeout(timer)
  }, [])

  // Electron & Android APK Güncelleme Kontrolü
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getAppVersion().then((v) => setAppVersion(v)).catch(() => {})
      const unsubscribe = window.electronAPI.onUpdateStatus((data) => setUpdateInfo(data))
      return unsubscribe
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

  // Android APK Deep Link Dinleyicisi (Google Girişinden Uygulamaya Dönüş)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let listenerHandle = null
    CapApp.addListener('appUrlOpen', async ({ url }) => {
      if (!url || !url.startsWith('com.kolayrandevu.pro://login-callback')) return
      await Browser.close().catch(() => {})

      const hashPart = url.split('#')[1]
      if (hashPart) {
        const params = new URLSearchParams(hashPart)
        const access_token = params.get('access_token')
        const refresh_token = params.get('refresh_token')
        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token })
          return
        }
      }

      const queryPart = url.split('?')[1]?.split('#')[0]
      if (queryPart) {
        const params = new URLSearchParams(queryPart)
        const code = params.get('code')
        if (code) {
          await supabase.auth.exchangeCodeForSession(code)
        }
      }
    }).then((h) => { listenerHandle = h })

    return () => {
      if (listenerHandle) listenerHandle.remove()
    }
  }, [])

  // Yorumları yükle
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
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
    const targetBizId = publicUserId || selectedBiz?.id
    if (targetBizId && pubDate) {
      supabase
        .rpc('get_booked_slots', { p_business_id: targetBizId, p_date: pubDate })
        .then(({ data }) => {
          setBookedSlots((data || []).map((row) => row.appt_time))
        })
    }
  }, [publicUserId, selectedBiz, pubDate])

  function toggleFavorite(bizId) {
    setFavorites((prev) => {
      const next = prev.includes(bizId) ? prev.filter((id) => id !== bizId) : [...prev, bizId]
      localStorage.setItem('kr_favorites', JSON.stringify(next))
      return next
    })
  }

  function getBizRating(bizId) {
    const list = allReviews.filter((r) => r.business_id === bizId)
    if (list.length === 0) return null
    const avg = list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length
    return { avg: avg.toFixed(1), count: list.length, list }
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

      let actualRole = 'customer'
      if (user.user_metadata?.role === 'business' || biz || pendingOAuthRole === 'business') {
        actualRole = 'business'
      }

      if (expectedRole && expectedRole !== actualRole) {
        await supabase.auth.signOut()
        setAuthMsg({
          type: 'error',
          text:
            actualRole === 'business'
              ? 'Bu hesap bir İşletme hesabıdır! Lütfen "İşletme / Kuaför" sekmesinden giriş yapın.'
              : 'Bu hesap bir Müşteri hesabıdır! Lütfen "Müşteri Hesabı" sekmesinden giriş yapın.',
        })
        return
      }

      if (actualRole === 'business') {
        if (!biz) {
          const defaultName = user.user_metadata?.business_name || user.user_metadata?.full_name || 'İşletmem'
          const { data: inserted } = await supabase
            .from('businesses')
            .insert({ id: user.id, business_name: defaultName, phone: user.user_metadata?.phone || null })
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

  async function handlePublicBooking(e) {
    e.preventDefault()
    const targetBizId = publicUserId || selectedBiz?.id
    if (!targetBizId) return
    if (!pubSelectedSvc) { alert('Lütfen bir hizmet seçin.'); return }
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
      status: 'pending'
    })
    if (error) {
      if (error.code === '23505') {
        alert('Bu saat az önce başka bir müşteri tarafından alındı! Lütfen başka bir saat seçin.')
        setBookedSlots((prev) => [...prev, pubTime])
        setPubTime('')
      } else {
        alert('Hata: ' + error.message)
      }
    } else {
      setPubSuccess(true)
      setBookedSlots((prev) => [...prev, pubTime])
      if (session?.user) loadCustomerData(session.user)
    }
  }

  async function handleCancelCustomerAppointment(id) {
    if (!confirm('Bu randevuyu iptal etmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (error) {
      alert('İptal edilemedi: ' + error.message)
    } else {
      setMyAppointments((prev) => prev.filter((a) => a.id !== id))
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault()
    if (!reviewAppt || !session?.user) return
    const { data, error } = await supabase.from('reviews').insert({
      business_id: reviewAppt.user_id,
      customer_id: session.user.id,
      appointment_id: reviewAppt.id,
      customer_name: reviewAppt.client_name || session.user.email?.split('@')[0] || 'Müşteri',
      rating: reviewRating,
      comment: reviewComment.trim(),
    }).select().single()

    if (error) {
      alert('Yorum gönderilemedi: ' + error.message)
    } else {
      setAllReviews((prev) => [data, ...prev])
      setReviewAppt(null)
      setReviewRating(5)
      setReviewComment('')
      alert('Değerlendirmeniz için teşekkürler!')
    }
  }

  function checkSubscriptionValid(biz) {
    if (!biz || !biz.is_active) return false
    if (biz.subscription_ends_at && new Date(biz.subscription_ends_at) <= new Date()) return false
    return true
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
    const { data, error } = await supabase.from('businesses').update({
      business_name: formBizName.trim(),
      city: formCity.trim(),
      category: formCategory,
      description: formDesc.trim(),
      iban: formIban.trim(),
      iban_name: formIbanName.trim(),
      deposit_price: Number(formDeposit) || 0,
      work_start: formWorkStart,
      work_end: formWorkEnd,
      closed_days: formClosedDays,
    }).eq('id', business.id).select().single()

    if (error) {
      alert('Kaydedilemedi: ' + error.message)
      return
    }
    if (data) {
      setBusiness(data)
      alert('İşletme profili, çalışma saatleri ve IBAN bilgileri kaydedildi!')
    }
  }

  function toggleClosedDay(dayId) {
    setFormClosedDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    )
  }

  async function handleAddAppointment(e) {
    e.preventDefault()
    if (!isValidTRPhone(clientPhone)) {
      alert('Lütfen geçerli bir cep telefonu numarası girin! (Örn: 0555 123 45 67)')
      return
    }
    const conflict = appointments.some((a) => a.appt_date === apptDate && a.appt_time === apptTime)
    if (conflict) {
      alert(`${formatDateTR(apptDate)} saat ${apptTime} zaten dolu! Lütfen başka bir saat seçin.`)
      return
    }

    const { data, error } = await supabase.from('appointments').insert({
      user_id: session.user.id,
      client_name: clientName.trim(),
      client_phone: clientPhone.trim(),
      service_name: serviceName.trim(),
      price: Number(price) || 0,
      appt_date: apptDate,
      appt_time: apptTime,
      notes: clientNote.trim(),
      status: 'pending',
    }).select().single()

    if (error) { alert('Hata: ' + error.message); return }
    setAppointments((prev) => [...prev, data].sort((a, b) => (a.appt_date + a.appt_time).localeCompare(b.appt_date + b.appt_time)))
    setClientName(''); setClientPhone(''); setServiceName(''); setPrice(''); setClientNote('')
  }

  async function toggleStatus(appt) {
    const nextStatus = appt.status === 'completed' ? 'pending' : 'completed'
    const { data, error } = await supabase.from('appointments').update({ status: nextStatus }).eq('id', appt.id).select().single()
    if (!error && data) setAppointments((prev) => prev.map((a) => (a.id === appt.id ? data : a)))
  }

  async function deleteAppointment(id) {
    if (!confirm('Randevuyu silmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (!error) setAppointments((prev) => prev.filter((a) => a.id !== id))
  }

  function exportAppointmentsCSV() {
    const headers = ['Müşteri', 'Telefon', 'Hizmet', 'Ücret (TL)', 'Tarih', 'Saat', 'Durum', 'Not']
    const rows = appointments.map((a) => [
      a.client_name, a.client_phone, a.service_name, a.price,
      formatDateTR(a.appt_date), a.appt_time,
      a.status === 'completed' ? 'Tamamlandı' : 'Bekliyor', a.notes || '',
    ])
    const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `randevular-${getTodayISO()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function sendWhatsAppReminder(appt) {
    const bizName = business?.business_name || 'İşletmemiz'
    const msg = `Merhaba ${appt.client_name}, ${bizName} olarak ${formatDateTR(appt.appt_date)} tarihindeki saat ${appt.appt_time} '${appt.service_name}' randevunuzu hatırlatmak isteriz.`
    window.open(`https://wa.me/${formatPhoneForWA(appt.client_phone)}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function sendWhatsAppReceipt(appt) {
    const bizName = business?.business_name || 'İşletmemiz'
    const msg = [
      `✅ *RANDEVU ONAY FİŞİ*`,
      `━━━━━━━━━━━━━━`,
      `🏪 İşletme: ${bizName}`,
      business?.city ? `📍 Konum: ${business.city}` : '',
      `👤 Müşteri: ${appt.client_name}`,
      `✂️ Hizmet: ${appt.service_name}`,
      `📅 Tarih: ${formatDateTR(appt.appt_date)}`,
      `⏰ Saat: ${appt.appt_time}`,
      `💰 Ücret: ${Number(appt.price).toLocaleString('tr-TR')} ₺`,
      `━━━━━━━━━━━━━━`,
      `Sizi bekliyoruz!`,
    ].filter(Boolean).join('\n')
    window.open(`https://wa.me/${formatPhoneForWA(appt.client_phone)}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function sendWhatsAppRecall(customer) {
    const bizName = business?.business_name || 'İşletmemiz'
    const msg = `Merhaba ${customer.name}, ${bizName} olarak sizi özledik! Bu haftaya özel randevu oluşturmak isterseniz bekleriz.`
    window.open(`https://wa.me/${formatPhoneForWA(customer.phone)}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  async function handleAddService(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('services').insert({
      user_id: session.user.id,
      name: newSvcName.trim(),
      price: Number(newSvcPrice) || 0,
      duration_min: Number(newSvcDuration) || 30,
    }).select().single()
    if (error) { alert('Hata: ' + error.message); return }
    setServices((prev) => [data, ...prev])
    setNewSvcName(''); setNewSvcPrice(''); setNewSvcDuration('30')
  }

  async function deleteService(id) {
    const { error } = await supabase.from('services').delete().eq('id', id)
    if (!error) setServices((prev) => prev.filter((s) => s.id !== id))
  }

  const today = getTodayISO()
  const tomorrow = getTomorrowISO()

  const stats = useMemo(() => {
    const todayCount = appointments.filter((a) => a.appt_date === today).length
    const pendingCount = appointments.filter((a) => a.status === 'pending').length
    const revenue = appointments.filter((a) => a.status === 'completed').reduce((sum, a) => sum + Number(a.price || 0), 0)
    const topSvcMap = new Map()
    appointments.forEach((a) => topSvcMap.set(a.service_name, (topSvcMap.get(a.service_name) || 0) + 1))
    let topService = '-'
    let topCount = 0
    for (const [k, v] of topSvcMap.entries()) {
      if (v > topCount) { topCount = v; topService = k }
    }
    return { todayCount, pendingCount, revenue, topService, totalCount: appointments.length }
  }, [appointments, today])

  const last7DaysChart = useMemo(() => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const total = appointments.filter((a) => a.appt_date === iso && a.status === 'completed').reduce((s, a) => s + Number(a.price || 0), 0)
      days.push({ iso, label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`, total })
    }
    const max = Math.max(...days.map((d) => d.total), 1)
    return days.map((d) => ({ ...d, pct: Math.round((d.total / max) * 100) }))
  }, [appointments])

  const filteredAppointments = useMemo(() => {
    const q = search.toLowerCase().trim()
    return appointments.filter((a) => {
      const matchSearch = !q || a.client_name.toLowerCase().includes(q) || a.service_name.toLowerCase().includes(q)
      if (!matchSearch) return false
      if (filterStatus === 'today') return a.appt_date === today
      if (filterStatus === 'tomorrow') return a.appt_date === tomorrow
      if (filterStatus === 'pending') return a.status === 'pending'
      if (filterStatus === 'completed') return a.status === 'completed'
      return true
    })
  }, [appointments, search, filterStatus, today, tomorrow])

  const customersSummary = useMemo(() => {
    const map = new Map()
    appointments.forEach((a) => {
      const key = formatPhoneForWA(a.client_phone) || a.client_name.toLowerCase()
      const existing = map.get(key)
      if (!existing) {
        map.set(key, { key, name: a.client_name, phone: a.client_phone, lastDate: a.appt_date, visits: 1, totalSpent: a.status === 'completed' ? Number(a.price || 0) : 0 })
      } else {
        existing.visits += 1
        if (a.appt_date > existing.lastDate) existing.lastDate = a.appt_date
        if (a.status === 'completed') existing.totalSpent += Number(a.price || 0)
      }
    })
    const now = new Date()
    return Array.from(map.values()).map((c) => {
      const diffDays = Math.floor((now - new Date(c.lastDate)) / (1000 * 60 * 60 * 24))
      return { ...c, daysSince: isNaN(diffDays) ? 0 : diffDays }
    }).sort((a, b) => b.daysSince - a.daysSince)
  }, [appointments])

  const filteredMarket = useMemo(() => {
    const q = marketSearch.toLowerCase().trim()
    return marketBusinesses.filter((b) => {
      if (marketCat === '❤️ Favoriler' && !favorites.includes(b.id)) return false
      if (marketCat !== 'Tümü' && marketCat !== '❤️ Favoriler' && (b.category || 'Kuaför & Berber') !== marketCat) return false
      return !q || b.business_name.toLowerCase().includes(q) || (b.city || '').toLowerCase().includes(q)
    })
  }, [marketBusinesses, marketSearch, marketCat, favorites])

  const cardBg = darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
  const inputBg = darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900'
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500'

  const updateBanner = (updateInfo || apkUpdate) && (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
      {updateInfo ? (
        <>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-indigo-300">
              {updateInfo.status === 'available' && `Yeni Güncelleme Mevcut (v${updateInfo.version})`}
              {updateInfo.status === 'downloading' && `İndiriliyor... %${Math.round(updateInfo.percent || 0)}`}
              {updateInfo.status === 'downloaded' && 'Hazır! Yeniden başlatılıyor...'}
            </p>
            <p className="text-[11px] text-slate-300">Yeni özellikleri kullanmak için güncelleyin.</p>
          </div>
          {updateInfo.status === 'available' && (
            <button
              onClick={() => { setUpdateInfo({ ...updateInfo, status: 'downloading', percent: 0 }); window.electronAPI?.startDownload() }}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Güncelle
            </button>
          )}
        </>
      ) : (
        <>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-amber-300">📱 Yeni APK Mevcut (v{apkUpdate.latest_version})</p>
            <p className="text-[11px] text-slate-300">{apkUpdate.release_notes || 'Yeni sürümü hemen indirin.'}</p>
          </div>
          <a
            href={apkUpdate.download_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> İndir
          </a>
        </>
      )}
    </div>
  )

  function renderBookingCard(showBackBtn = false) {
    const bizRating = getBizRating(pubBusiness.id)
    const selectedDayOfWeek = new Date(pubDate + 'T12:00:00').getDay()
    const isDayClosed = Array.isArray(pubBusiness.closed_days) && pubBusiness.closed_days.includes(selectedDayOfWeek)
    const slots = generateSlots(pubBusiness.work_start, pubBusiness.work_end)

    return (
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-5 mx-auto text-slate-800">
        {showBackBtn && (
          <button onClick={() => setSelectedBiz(null)} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-4 h-4" /> Tüm Salonlara Dön
          </button>
        )}

        <div className="text-center space-y-1.5 flex flex-col items-center">
          <BrandLogo size="lg" />
          <h1 className="text-2xl font-black text-slate-900 pt-1">{pubBusiness.business_name}</h1>
          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap justify-center">
            {pubBusiness.city && (
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {pubBusiness.city}</span>
            )}
            {bizRating && (
              <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {bizRating.avg} ({bizRating.count} yorum)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Çalışma Saatleri: {pubBusiness.work_start || '09:00'} – {pubBusiness.work_end || '19:00'}
          </p>
        </div>

        {pubSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center space-y-3">
            <Check className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="font-bold text-lg">Randevu Talebiniz Alındı!</h2>
            <p className="text-xs text-emerald-700">Durumu "Randevularım" sekmesinden takip edebilirsiniz.</p>
            <button onClick={() => { setPubSuccess(false); setPubTime('') }} className="text-xs font-bold text-emerald-700 underline mt-2">
              Yeni Randevu Al
            </button>
          </div>
        ) : (
          <form onSubmit={handlePublicBooking} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Hizmet Seçin</label>
              {pubServices.length === 0 ? (
                <p className="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">Bu işletme henüz hizmet eklememiş.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {pubServices.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => setPubSelectedSvc(s)}
                      className={`p-3 rounded-2xl border text-xs flex justify-between items-center cursor-pointer transition ${
                        pubSelectedSvc?.id === s.id ? 'border-indigo-600 bg-indigo-50/70 font-bold shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>{s.name} ({s.duration_min} dk)</span>
                      <span className="text-indigo-600 font-bold">{Number(s.price).toLocaleString('tr-TR')} ₺</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">2. Tarih Seçin</label>
              <input
                type="date"
                required
                min={getTodayISO()}
                value={pubDate}
                onChange={(e) => { setPubDate(e.target.value); setPubTime('') }}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-700">3. Uygun Saat Seçin</label>
                <span className="text-[10px] text-slate-400">🟢 Boş | 🔴 Dolu</span>
              </div>
              {isDayClosed ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center text-xs font-bold text-rose-700">
                  Bu işletme seçtiğiniz günde kapalıdır. Lütfen başka bir tarih seçin.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-50 rounded-2xl border border-slate-200">
                  {slots.map((t) => {
                    const isBooked = bookedSlots.includes(t)
                    const isSelected = pubTime === t
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setPubTime(t)}
                        className={`py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center ${
                          isBooked
                            ? 'bg-rose-50 text-rose-300 cursor-not-allowed border border-rose-100 line-through'
                            : isSelected
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600'
                        }`}
                      >
                        {t}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Adınız Soyadınız</label>
                <input type="text" required placeholder="Ayşe Yılmaz" value={pubName} onChange={(e) => setPubName(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Telefonunuz</label>
                <input type="tel" required placeholder="05XXXXXXXXX" value={pubPhone} onChange={(e) => setPubPhone(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Not (İsteğe Bağlı)</label>
              <input type="text" placeholder="Örn: Kısa kesim olsun" value={pubNote} onChange={(e) => setPubNote(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none" />
            </div>

            {pubBusiness?.iban && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <CreditCard className="w-4 h-4 text-amber-700" />
                  <span>Ön Ödeme (Kapora) Bilgileri</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Randevunun kesinleşmesi için <span className="font-bold underline">{pubBusiness.deposit_price ?? 150} TL</span> kaporayı gönderin:
                </p>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200 flex items-center justify-between gap-2">
                  <div className="space-y-0.5 overflow-hidden">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{pubBusiness.iban_name || pubBusiness.business_name}</p>
                    <p className="font-mono font-bold text-slate-800 text-xs truncate">{pubBusiness.iban}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(pubBusiness.iban)
                      setPubCopiedIban(true)
                      setTimeout(() => setPubCopiedIban(false), 2000)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    {pubCopiedIban ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {pubCopiedIban ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
              </div>
            )}

            <button disabled={isDayClosed} type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold py-3 rounded-2xl text-sm transition shadow-lg shadow-indigo-600/20">
              {pubBusiness?.iban ? 'Kaporayı Gönderdim, Randevuyu Onayla' : 'Randevuyu Onayla'}
            </button>
          </form>
        )}

        {bizRating && bizRating.list.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-700">Müşteri Yorumları ({bizRating.count})</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {bizRating.list.slice(0, 5).map((r) => (
                <div key={r.id} className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{r.customer_name}</span>
                    <span className="text-amber-500 font-bold">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                  </div>
                  {r.comment && <p className="text-slate-600 text-[11px]">{r.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // SİNEMATİK AÇILIŞ ANİMASYONU (SPLASH SCREEN)
  if (showSplash && !publicUserId) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white select-none relative overflow-hidden">
        <div className="absolute w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-3xl animate-pulse -top-32 -left-32" />
        <div className="absolute w-[500px] h-[500px] bg-amber-500/15 rounded-full blur-3xl animate-pulse -bottom-32 -right-32" />
        <div className="relative z-10 flex flex-col items-center space-y-5">
          <div className="relative">
            <div className="absolute -inset-4 rounded-full bg-indigo-500/25 blur-xl animate-ping" />
            <div className="relative animate-bounce">
              <BrandLogo size="lg" />
            </div>
          </div>
          <div className="text-center space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-indigo-100 to-amber-200 bg-clip-text text-transparent">
              KolayRandevu Pro
            </h1>
            <p className="text-xs font-bold tracking-[0.25em] text-amber-400 uppercase flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Randevu & Güzellik Pazaryeri
            </p>
          </div>
          <div className="w-60 h-1.5 bg-slate-800/80 rounded-full overflow-hidden mt-4 p-[1px] border border-slate-700">
            <div className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 rounded-full animate-pulse w-full" />
          </div>
          <span className="text-[10px] font-semibold text-slate-500 tracking-wider">v{appVersion} Yükleniyor...</span>
        </div>
      </div>
    )
  }

  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-600 font-bold">İşletme bulunamadı.</div>
    return <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">{renderBookingCard(false)}</div>
  }

  if (!isConfigured) return <div className="min-h-screen flex items-center justify-center">Supabase ayarlarını kontrol edin.</div>
  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl -top-24 -left-24" />
        <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -bottom-24 -right-24" />

        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-7 sm:p-8 space-y-5 relative z-10">
          <div className="text-center space-y-1.5 flex flex-col items-center">
            <BrandLogo size="lg" />
            <h1 className="text-2xl font-black text-slate-900 pt-1">KolayRandevu Pro</h1>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button type="button" onClick={() => { setAuthTab('customer'); setAuthMsg({ type: '', text: '' }) }} className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${authTab === 'customer' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              👤 Müşteri Hesabı
            </button>
            <button type="button" onClick={() => { setAuthTab('business'); setAuthMsg({ type: '', text: '' }) }} className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${authTab === 'business' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              ✂️ İşletme / Kuaför
            </button>
          </div>

          {!window.electronAPI && (
            <>
              <button type="button" onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl border border-slate-300 text-xs transition shadow-sm">
                <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center font-black text-indigo-600">G</span>
                {authTab === 'customer' ? 'Google ile Müşteri Girişi' : 'Google ile İşletme Girişi'}
              </button>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <div className="flex-1 h-px bg-slate-200" />
                <span>veya e-posta ile</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>
            </>
          )}

          {authMsg.text && (
            <div className={`p-3.5 rounded-xl text-xs font-medium ${authMsg.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              {authMsg.text}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-3.5">
            {isRegister && authTab === 'business' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">İşletme Adı</label>
                <input type="text" required placeholder="Örn: Elit Kuaför" value={regBusinessName} onChange={(e) => setRegBusinessName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
              </div>
            )}
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Telefon Numarası</label>
                <input type="tel" required placeholder="05XX XXX XX XX" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">E-posta</label>
              <input type="email" required placeholder="ornek@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Şifre</label>
              <input type="password" required minLength={6} placeholder="En az 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
            </div>
            <button type="submit" disabled={authSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-md">
              {authSubmitting ? 'İşleniyor...' : isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500">
            {isRegister ? 'Zaten hesabınız var mı?' : 'Henüz hesabınız yok mu?'}{' '}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setAuthMsg({ type: '', text: '' }) }} className="text-indigo-600 font-semibold hover:underline">
              {isRegister ? 'Giriş Yap' : 'Kayıt Ol'}
            </button>
          </div>
        </div>
        {updateBanner}
      </div>
    )
  }

  if (userRole === 'customer') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" />
              <div>
                <h1 className="text-base font-black text-slate-900">KolayRandevu Keşfet</h1>
                <p className="text-xs text-slate-500">{session.user.email}</p>
              </div>
            </div>
            <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 px-3 py-1.5 rounded-xl border border-slate-200">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>

          <div className="max-w-5xl mx-auto px-4 flex gap-2 border-t border-slate-100 pt-1">
            <button onClick={() => { setCustTab('explore'); setSelectedBiz(null) }} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition ${custTab === 'explore' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
              <Store className="w-4 h-4" /> Salonları Keşfet ({marketBusinesses.length})
            </button>
            <button onClick={() => { setCustTab('my_appts'); setSelectedBiz(null) }} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition ${custTab === 'my_appts' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
              <Calendar className="w-4 h-4" /> Randevularım ({myAppointments.length})
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-6 pb-20">
          {custTab === 'explore' && (
            selectedBiz ? (
              renderBookingCard(true)
            ) : (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 px-3 py-1 rounded-full mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Hızlı & Güvenli Randevu
                  </span>
                  <h2 className="text-2xl font-black">Şehrindeki En İyi Salonları Keşfet</h2>
                  <p className="text-xs text-indigo-100 mt-1">Boş saatleri canlı gör, puanları incele, beklemeden hizmet al.</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input type="text" placeholder="Kuaför adı veya şehir/ilçe ara..." value={marketSearch} onChange={(e) => setMarketSearch(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    {CATEGORIES.map((cat) => (
                      <button key={cat} onClick={() => setMarketCat(cat)} className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${marketCat === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredMarket.length === 0 ? (
                  <div className="text-center py-14 bg-white rounded-3xl border border-dashed border-slate-300 text-slate-400 text-sm">
                    Bu kriterlere uygun aktif işletme bulunamadı.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredMarket.map((b) => {
                      const isFav = favorites.includes(b.id)
                      const rating = getBizRating(b.id)
                      return (
                        <div key={b.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition flex flex-col justify-between">
                          <div className="h-20 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 p-4 flex items-start justify-between">
                            <span className="text-[10px] font-bold bg-white/95 text-indigo-700 px-2.5 py-1 rounded-full shadow-sm">
                              {b.category || 'Kuaför & Berber'}
                            </span>
                            <button onClick={() => toggleFavorite(b.id)} className="p-1.5 rounded-full bg-white/90 hover:bg-white shadow-sm transition" title="Favorilere Ekle">
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
                            </button>
                          </div>

                          <div className="p-5 -mt-8 space-y-4 flex-1 flex flex-col justify-between">
                            <div className="space-y-2">
                              <BrandLogo size="md" />
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <h2 className="text-base font-black text-slate-900 truncate">{b.business_name}</h2>
                                  {rating && (
                                    <span className="text-[11px] font-bold text-amber-600 flex items-center gap-0.5 shrink-0">
                                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rating.avg}
                                    </span>
                                  )}
                                </div>
                                {b.city && (
                                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                    <MapPin className="w-3.5 h-3.5 text-rose-500" /> {b.city}
                                  </p>
                                )}
                              </div>
                              {b.description && <p className="text-xs text-slate-500 line-clamp-2">{b.description}</p>}
                            </div>

                            <div className="space-y-3 pt-2 border-t border-slate-100">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">Kapora:</span>
                                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg">
                                  {b.iban ? `${b.deposit_price ?? 150} ₺` : 'Ön Ödemesiz'}
                                </span>
                              </div>
                              <button onClick={() => openShopForCustomer(b)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition">
                                Müsait Saatleri Gör & Randevu Al
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          )}

          {custTab === 'my_appts' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900">Aldığım Randevular</h2>
              {myAppointments.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm border border-dashed rounded-xl">
                  Henüz randevu almadınız.
                </div>
              ) : (
                <div className="space-y-3">
                  {myAppointments.map((a) => {
                    const shop = marketBusinesses.find((b) => b.id === a.user_id)
                    const isDone = a.status === 'completed'
                    const alreadyReviewed = allReviews.some((r) => r.appointment_id === a.id)
                    return (
                      <div key={a.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{shop?.business_name || 'İşletme'}</span>
                            <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {isDone ? 'Onaylandı / Tamamlandı' : 'Onay Bekliyor'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                            <span>📅 {formatDateTR(a.appt_date)} - ⏰ {a.appt_time}</span>
                            <span>✂️ {a.service_name}</span>
                            <span className="font-bold text-slate-700">{Number(a.price).toLocaleString('tr-TR')} ₺</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isDone && (
                            <button onClick={() => handleCancelCustomerAppointment(a.id)} className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold">
                              İptal Et
                            </button>
                          )}
                          {isDone && !alreadyReviewed && (
                            <button onClick={() => setReviewAppt(a)} className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold">
                              <Star className="w-3.5 h-3.5" /> Puan Ver
                            </button>
                          )}
                          {alreadyReviewed && (
                            <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" /> Değerlendirildi
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </main>

        {reviewAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-sm w-full bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-slate-900">Hizmeti Değerlendirin</h3>
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button key={num} type="button" onClick={() => setReviewRating(num)} className="p-1">
                      <Star className={`w-8 h-8 ${num <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
                <textarea rows={3} placeholder="Yorumunuz (isteğe bağlı)..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none" />
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs">Gönder</button>
                  <button type="button" onClick={() => setReviewAppt(null)} className="px-4 bg-slate-100 text-slate-600 font-semibold py-2.5 rounded-xl text-xs">Vazgeç</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {updateBanner}
      </div>
    )
  }

  if (business && !checkSubscriptionValid(business)) {
    const isExpired = business.is_active && business.subscription_ends_at && new Date(business.subscription_ends_at) <= new Date()
    const waText = `Merhaba, KolayRandevu Pro aktivasyonu için yazıyorum. İşletme: ${business.business_name}, E-posta: ${session.user.email}`

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto"><Lock className="w-7 h-7" /></div>
          <h1 className="text-xl font-bold text-slate-900">{isExpired ? 'Süre Doldu' : 'Onay Bekliyor'}</h1>
          <a href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm transition">
            <MessageCircle className="w-4 h-4" /> WhatsApp ile Aktivasyon İste
          </a>
          <button onClick={() => detectRoleAndLoad(session.user)} className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold py-2.5 rounded-xl text-xs transition"><RefreshCw className="w-3.5 h-3.5" /> Kontrol Et</button>
          <button onClick={() => supabase.auth.signOut()} className="w-full text-xs text-slate-500 hover:text-rose-600 py-1">Çıkış Yap</button>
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
              <h1 className="text-sm font-black truncate">{business?.business_name || 'İşletmem'}</h1>
              <p className={`text-[11px] truncate ${mutedText}`}>{session.user.email}</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${active ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : darkMode ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-slate-200/20">
          <button onClick={() => { const link = `${window.location.origin}?randevu=${session.user.id}`; navigator.clipboard.writeText(link); alert('Online Randevu Linkiniz Kopyalandı:\n\n' + link) }} className="w-full flex items-center justify-center gap-2 text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 py-2.5 rounded-xl transition">
            <Share2 className="w-3.5 h-3.5" /> Randevu Linki Kopyala
          </button>

          <div className="flex gap-2">
            <button onClick={() => setDarkMode(!darkMode)} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold transition ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Gündüz' : 'Gece'}
            </button>
            <button onClick={() => supabase.auth.signOut()} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-rose-200/50 text-rose-600 hover:bg-rose-500/10 text-xs font-semibold transition">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
          <p className={`text-[10px] text-center ${mutedText}`}>KolayRandevu Pro v{appVersion}</p>
        </div>
      </aside>

      <header className={`md:hidden border-b p-3 flex items-center justify-between sticky top-0 z-10 ${cardBg}`}>
        <div className="flex items-center gap-2.5">
          <BrandLogo size="md" />
          <span className="font-black text-sm">{business?.business_name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg border border-slate-300/30">
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-lg text-rose-500">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-8 max-w-6xl mx-auto w-full space-y-6 pb-24 md:pb-8">
        {loadingData && (
          <div className={`text-xs px-4 py-2 rounded-xl border inline-block ${cardBg}`}>
            Veriler senkronize ediliyor...
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Genel Bakış & Raporlar</h2>
                <p className={`text-xs ${mutedText}`}>İşletmenizin anlık performans özeti</p>
              </div>
              <button onClick={exportAppointmentsCSV} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition">
                <FileSpreadsheet className="w-4 h-4" /> Excel (CSV) İndir
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl border shadow-sm ${cardBg}`}>
                <p className={`text-xs font-semibold ${mutedText}`}>Bugünkü Randevular</p>
                <p className="text-3xl font-black mt-1">{stats.todayCount}</p>
              </div>
              <div className={`p-5 rounded-2xl border shadow-sm ${cardBg}`}>
                <p className={`text-xs font-semibold ${mutedText}`}>Bekleyen Onay</p>
                <p className="text-3xl font-black text-amber-500 mt-1">{stats.pendingCount}</p>
              </div>
              <div className={`p-5 rounded-2xl border shadow-sm ${cardBg}`}>
                <p className={`text-xs font-semibold ${mutedText}`}>Toplam Ciro</p>
                <p className="text-3xl font-black text-emerald-500 mt-1">{stats.revenue.toLocaleString('tr-TR')} ₺</p>
              </div>
              <div className={`p-5 rounded-2xl border shadow-sm ${cardBg}`}>
                <p className={`text-xs font-semibold ${mutedText}`}>En Popüler Hizmet</p>
                <p className="text-lg font-black text-indigo-500 mt-2 truncate">{stats.topService}</p>
              </div>
            </div>

            <div className={`p-6 rounded-3xl border shadow-sm space-y-5 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-500" /> Son 7 Günlük Kazanç Grafiği
                </h3>
                <span className={`text-xs ${mutedText}`}>Tamamlanan işlemler</span>
              </div>

              <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
                {last7DaysChart.map((d) => (
                  <div key={d.iso} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className={`text-[10px] font-bold ${mutedText}`}>{d.total > 0 ? `${d.total}₺` : ''}</span>
                    <div className="w-full max-w-[40px] bg-indigo-500/15 rounded-xl h-28 flex items-end overflow-hidden">
                      <div style={{ height: `${Math.max(d.pct, d.total > 0 ? 12 : 4)}%` }} className="w-full bg-gradient-to-t from-indigo-600 to-violet-500 rounded-xl transition-all duration-500" />
                    </div>
                    <span className={`text-[10px] font-semibold ${mutedText}`}>{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className={`lg:col-span-4 p-6 rounded-3xl border shadow-sm ${cardBg}`}>
              <h2 className="text-base font-bold mb-4">Yeni Randevu Ekle</h2>
              <form onSubmit={handleAddAppointment} className="space-y-3.5">
                {services.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-indigo-500 mb-1">Hızlı Hizmet Seç</label>
                    <select defaultValue="" onChange={(e) => { const svc = services.find(s => s.id === e.target.value); if (svc) { setServiceName(svc.name); setPrice(String(svc.price)) } }} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`}>
                      <option value="">-- Hizmet Seç --</option>
                      {services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.price} ₺)</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Müşteri Adı</label>
                  <input type="text" required placeholder="Ayşe Yılmaz" value={clientName} onChange={(e) => setClientName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Telefon</label>
                  <input type="tel" required placeholder="05XXXXXXXXX" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İşlem</label>
                    <input type="text" required placeholder="Saç Kesimi" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Ücret (₺)</label>
                    <input type="number" required min="0" placeholder="750" value={price} onChange={(e) => setPrice(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Tarih</label>
                    <input type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Saat</label>
                    <input type="time" required value={apptTime} onChange={(e) => setApptTime(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1.5 ${mutedText}`}>Hızlı Saat Seç</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30'].map((t) => (
                      <button key={t} type="button" onClick={() => setApptTime(t)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${apptTime === t ? 'bg-indigo-600 text-white border-indigo-600' : darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Müşteri Notu</label>
                  <input type="text" placeholder="Örn: Kısa kesim olsun" value={clientNote} onChange={(e) => setClientNote(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                </div>
                <button type="submit" className="w-full flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition">
                  <Plus className="w-4 h-4" /> Randevuyu Kaydet
                </button>
              </form>
            </section>

            <section className={`lg:col-span-8 p-6 rounded-3xl border shadow-sm ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-bold">Randevu Listesi</h2>
                <input type="text" placeholder="Müşteri ara..." value={search} onChange={(e) => setSearch(e.target.value)} className={`px-3 py-1.5 rounded-lg border text-xs focus:outline-none ${inputBg}`} />
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  { key: 'all', label: 'Tümü' },
                  { key: 'today', label: 'Bugün' },
                  { key: 'tomorrow', label: 'Yarın' },
                  { key: 'pending', label: 'Bekleyenler' },
                  { key: 'completed', label: 'Tamamlananlar' },
                ].map((f) => (
                  <button key={f.key} onClick={() => setFilterStatus(f.key)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${filterStatus === f.key ? 'bg-indigo-600 text-white shadow-sm' : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredAppointments.length === 0 ? (
                <div className={`text-center py-12 text-sm border border-dashed rounded-xl ${mutedText}`}>Randevu bulunamadı.</div>
              ) : (
                <div className="space-y-3">
                  {filteredAppointments.map((a) => {
                    const isDone = a.status === 'completed'
                    return (
                      <div key={a.id} className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${darkMode ? 'bg-slate-800/60 border-slate-700' : isDone ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'}`}>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${isDone ? 'line-through opacity-60' : ''}`}>{a.client_name}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDone ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>
                              {isDone ? 'Onaylandı' : 'Bekliyor'}
                            </span>
                          </div>
                          <div className={`text-xs flex flex-wrap gap-x-3 gap-y-1 ${mutedText}`}>
                            <span><Calendar className="w-3.5 h-3.5 inline mr-1" />{formatDateTR(a.appt_date)}</span>
                            <span><Clock className="w-3.5 h-3.5 inline mr-1" />{a.appt_time}</span>
                            <span>{a.service_name}</span>
                            <span className="font-bold text-emerald-500">{Number(a.price).toLocaleString('tr-TR')} ₺</span>
                            <span>{a.client_phone}</span>
                          </div>
                          {a.notes && <div className="text-xs text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg mt-1 inline-block">Not: {a.notes}</div>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          <button onClick={() => sendWhatsAppReceipt(a)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold" title="Onay Fişi Gönder">
                            <FileText className="w-3.5 h-3.5" /> Fiş
                          </button>
                          <button onClick={() => sendWhatsAppReminder(a)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                            <MessageCircle className="w-3.5 h-3.5" /> Hatırlat
                          </button>
                          <button onClick={() => toggleStatus(a)} className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${darkMode ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                            {isDone ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />} {isDone ? 'Geri Al' : 'Onayla'}
                          </button>
                          <button onClick={() => deleteAppointment(a.id)} className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className={`lg:col-span-4 p-6 rounded-3xl border shadow-sm ${cardBg}`}>
              <h2 className="text-base font-bold mb-4">Yeni Hizmet Ekle</h2>
              <form onSubmit={handleAddService} className="space-y-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Hizmet Adı</label>
                  <input type="text" required placeholder="Saç Kesimi" value={newSvcName} onChange={(e) => setNewSvcName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Fiyat (₺)</label>
                    <input type="number" required min="0" placeholder="500" value={newSvcPrice} onChange={(e) => setNewSvcPrice(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Süre (dk)</label>
                    <input type="number" required min="5" value={newSvcDuration} onChange={(e) => setNewSvcDuration(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${inputBg}`} />
                  </div>
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition">+ Hizmeti Kaydet</button>
              </form>
            </section>
            <section className={`lg:col-span-8 p-6 rounded-3xl border shadow-sm ${cardBg}`}>
              <h2 className="text-base font-bold mb-4">Kayıtlı Hizmetler</h2>
              {services.length === 0 ? (
                <div className={`text-center py-10 text-sm border border-dashed rounded-xl ${mutedText}`}>Henüz hizmet yok.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.map(s => (
                    <div key={s.id} className={`p-4 rounded-2xl border flex justify-between items-center ${darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-slate-200'}`}>
                      <div>
                        <p className="font-bold text-sm">{s.name}</p>
                        <p className={`text-xs ${mutedText}`}>{Number(s.price).toLocaleString('tr-TR')} ₺ • {s.duration_min} dk</p>
                      </div>
                      <button onClick={() => deleteService(s.id)} className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'recall' && (
          <section className={`p-6 rounded-3xl border shadow-sm space-y-4 ${cardBg}`}>
            <h2 className="text-base font-bold">Müşteri Geri Çağırma Radarı</h2>
            {customersSummary.length === 0 ? (
              <div className={`text-center py-10 text-sm border border-dashed rounded-xl ${mutedText}`}>Henüz müşteri yok.</div>
            ) : (
              <div className="space-y-3">
                {customersSummary.map(c => (
                  <div key={c.key} className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4 ${darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-slate-200'}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{c.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.daysSince >= 30 ? 'bg-rose-500/20 text-rose-500' : 'bg-indigo-500/15 text-indigo-400'}`}>
                          {c.daysSince <= 0 ? 'Bugün geldi' : `${c.daysSince} gün önce geldi`}
                        </span>
                      </div>
                      <p className={`text-xs mt-1 ${mutedText}`}>Tel: {c.phone} • Ziyaret: {c.visits} • Harcama: {c.totalSpent.toLocaleString('tr-TR')} ₺</p>
                    </div>
                    <button onClick={() => sendWhatsAppRecall(c)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0">
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp ile Davet Et
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'settings' && (
          <section className={`max-w-xl p-6 rounded-3xl border shadow-sm space-y-4 ${cardBg}`}>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-500" /> İşletme Vitrin, Saatler & IBAN
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İşletme Adı</label>
                <input type="text" required value={formBizName} onChange={(e) => setFormBizName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İl / İlçe</label>
                  <input type="text" placeholder="İstanbul / Kadıköy" value={formCity} onChange={(e) => setFormCity(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Kategori</label>
                  <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}>
                    {CATEGORIES.filter((c) => c !== 'Tümü' && c !== '❤️ Favoriler').map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Kısa Tanıtım</label>
                <input type="text" placeholder="10 yıllık tecrübe, profesyonel kesim..." value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/20">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Açılış Saati</label>
                  <input type="time" value={formWorkStart} onChange={(e) => setFormWorkStart(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Kapanış Saati</label>
                  <input type="time" value={formWorkEnd} onChange={(e) => setFormWorkEnd(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${mutedText}`}>Kapalı (Tatil) Günleri</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_LABELS.map((d) => {
                    const isClosed = formClosedDays.includes(d.id)
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleClosedDay(d.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                          isClosed ? 'bg-rose-600 text-white border-rose-600' : darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {d.short} {isClosed ? '✕' : ''}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/20 space-y-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>IBAN Hesap Sahibi</label>
                  <input type="text" placeholder="Örn: Arda Türkmen" value={formIbanName} onChange={(e) => setFormIbanName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>IBAN Numaranız</label>
                  <input type="text" placeholder="TR..." value={formIban} onChange={(e) => setFormIban(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none ${inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Talep Edilen Kapora Tutarı (₺)</label>
                  <input type="number" min="0" value={formDeposit} onChange={(e) => setFormDeposit(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`} />
                </div>
              </div>

              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl text-xs transition shadow-md">
                Ayarları Kaydet
              </button>
            </form>
          </section>
        )}
      </main>

      <nav className={`md:hidden fixed bottom-0 left-0 right-0 border-t flex justify-around py-2 z-20 ${cardBg}`}>
        {navItems.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${active ? 'text-indigo-500' : mutedText}`}>
              <Icon className="w-4 h-4" />
              {item.label.split(' ')[0]}
            </button>
          )
        })}
      </nav>
      {updateBanner}
    </div>
  )
}