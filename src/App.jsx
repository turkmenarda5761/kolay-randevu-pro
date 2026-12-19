import { useState, useEffect } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import {
  LogOut, Download, Moon, Sun, Palette, QrCode,
  Share2, AlertCircle, Lock, RefreshCw, MessageCircle
} from 'lucide-react'
import {
  APP_VERSION,
  ADMIN_WHATSAPP,
  THEMES,
  getTodayISO,
  formatDateTR,
  formatPhoneForWA,
  isValidTRPhone,
  isNewerVersion
} from './utils'
import AuthView, { BrandLogo, SplashScreen } from './components/AuthView'
import Marketplace from './components/Marketplace'
import PartnerDashboard from './components/PartnerDashboard'

export default function App() {
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('kr_theme') || 'indigo')
  const theme = THEMES[themeKey] || THEMES.indigo
  const [darkMode, setDarkMode] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const [session, setSession] = useState(null)
  const [loadingAuth, setLoadingAuth] = useState(true)
  const [userRole, setUserRole] = useState(null) // 'customer' | 'business'

  // Giriş / Kayıt
  const [authTab, setAuthTab] = useState('customer')
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regBusinessName, setRegBusinessName] = useState('')
  const [authMsg, setAuthMsg] = useState({ type: '', text: '' })
  const [authSubmitting, setAuthSubmitting] = useState(false)

  const publicUserId = new URLSearchParams(window.location.search).get('randevu')

  // İşletme State'leri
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

  // Güncelleme & QR Modalı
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
  const [editAppt, setEditAppt] = useState(null)

  // Hizmet Form & Düzenleme
  const [newSvcName, setNewSvcName] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('')
  const [newSvcDuration, setNewSvcDuration] = useState('30')
  const [editSvc, setEditSvc] = useState(null)

  // Müşteri Pazaryeri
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

  // Online Randevu
  const [pubBusiness, setPubBusiness] = useState(null)
  const [pubServices, setPubServices] = useState([])
  const [bookedSlots, setBookedSlots] = useState([])
  const [pubDate, setPubDate] = useState(getTodayISO())
  const [pubTime, setPubTime] = useState('')
  const [pubName, setPubName] = useState('')
  const [pubPhone, setPubPhone] = useState('')
  const [pubNote, setPubNote] = useState('')
  const [pubSuccess, setPubSuccess] = useState(false)

  function cycleTheme() {
    const keys = Object.keys(THEMES)
    const next = keys[(keys.indexOf(themeKey) + 1) % keys.length]
    setThemeKey(next)
    localStorage.setItem('kr_theme', next)
  }

  // 1. Açılış Animasyonu Timer
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 2000)
    return () => clearTimeout(t)
  }, [])

  // 2. Electron & Android APK Güncelleme Kontrolü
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

  // 3. Android Deep Link (Google Giriş Geri Dönüşü)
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

    return () => { if (handle) handle.remove() }
  }, [])

  // 4. Yorumları Çek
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

  // 5. Auth Oturumunu Dinle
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

  // 6. Rol Algılama & Veri Yükleme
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

  // 7. Dolu Saatleri Canlı Çek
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
    setPubTime('')
    setPubSuccess(false)
    const { data: svcs } = await supabase.from('services').select('*').eq('user_id', biz.id)
    setPubServices(svcs || [])
  }

  function checkSubscriptionValid(biz) {
    return Boolean(biz?.is_active) && (!biz?.subscription_ends_at || new Date(biz.subscription_ends_at) > new Date())
  }

  // Müşteri Çoklu Sepet Randevusu Kaydetme
  async function handlePublicBooking(e, mergedService) {
    e.preventDefault()
    const targetBizId = publicUserId || selectedBiz?.id
    if (!targetBizId || !mergedService) return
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
      service_name: mergedService.name,
      price: mergedService.price,
      appt_date: pubDate,
      appt_time: pubTime,
      notes: `${pubNote.trim() ? pubNote.trim() + ' | ' : ''}Kapora: ${pubBusiness?.deposit_price || selectedBiz?.deposit_price || 0} TL IBAN'a gönderildi bildirildi`,
      status: 'pending',
    })

    if (error) {
      if (error.code === '23505') {
        alert('Bu saat az önce başka bir müşteri tarafından alındı! Lütfen başka bir saat seçin.')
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
      alert('Lütfen geçerli bir cep telefonu numarası girin!')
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
      setAppointments((p) => p.map((a) => (a.id === data.id ? data : a)))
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
    if (!confirm('Randevuyu silmek istediğinize emin misiniz?')) return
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

  const bookingLink = session?.user ? `${window.location.origin}?randevu=${session.user.id}` : ''
  const cardBg = darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
  const inputBg = darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900'
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500'

  const updateBanner = (updateInfo || apkUpdate) && (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
      {updateInfo ? (
        <>
          <div>
            <p className="text-xs font-bold text-indigo-300">
              {updateInfo.status === 'available' ? `Yeni Güncelleme (v${updateInfo.version})` : updateInfo.status === 'downloading' ? `İndiriliyor... %${Math.round(updateInfo.percent || 0)}` : 'Hazır! Yeniden başlatılıyor...'}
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

  // 1. SİNEMATİK AÇILIŞ ANİMASYONU
  if (showSplash && !publicUserId) {
    return <SplashScreen appVersion={appVersion} />
  }

  // 2. DOĞRUDAN LİNKLE GİREN MÜŞTERİ (?randevu=...)
  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-600 font-bold">İşletme bulunamadı.</div>
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <Marketplace
          theme={theme}
          darkMode={false}
          cardBg="bg-white border-slate-200 text-slate-800"
          inputBg="bg-white border-slate-300 text-slate-900"
          mutedText="text-slate-500"
          marketBusinesses={[pubBusiness]}
          marketSearch=""
          setMarketSearch={() => {}}
          marketCat="Tümü"
          setMarketCat={() => {}}
          marketSort="newest"
          setMarketSort={() => {}}
          favorites={[]}
          toggleFavorite={() => {}}
          getBizRating={getBizRating}
          openShopForCustomer={() => {}}
          selectedBiz={pubBusiness}
          setSelectedBiz={() => {}}
          pubServices={pubServices}
          bookedSlots={bookedSlots}
          pubDate={pubDate}
          setPubDate={setPubDate}
          pubTime={pubTime}
          setPubTime={setPubTime}
          pubName={pubName}
          setPubName={setPubName}
          pubPhone={pubPhone}
          setPubPhone={setPubPhone}
          pubNote={pubNote}
          setPubNote={setPubNote}
          pubSuccess={pubSuccess}
          setPubSuccess={setPubSuccess}
          handlePublicBooking={handlePublicBooking}
          myAppointments={[]}
          handleCancelCustomerAppointment={() => {}}
          setReviewAppt={() => {}}
          allReviews={allReviews}
          userEmail={null}
        />
      </div>
    )
  }

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <AlertCircle className="w-5 h-5 mr-2 text-rose-500" />
        Supabase .env ayarlarını kontrol edin.
      </div>
    )
  }

  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>

  // 3. GİRİŞ / KAYIT EKRANI
  if (!session) {
    return (
      <AuthView
        theme={theme}
        authTab={authTab}
        setAuthTab={setAuthTab}
        isRegister={isRegister}
        setIsRegister={setIsRegister}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        regPhone={regPhone}
        setRegPhone={setRegPhone}
        regBusinessName={regBusinessName}
        setRegBusinessName={setRegBusinessName}
        authMsg={authMsg}
        setAuthMsg={setAuthMsg}
        authSubmitting={authSubmitting}
        onSubmit={handleAuth}
        onGoogleLogin={handleGoogleLogin}
        showGoogle={!window.electronAPI}
        updateBanner={updateBanner}
      />
    )
  }

  // 4. MÜŞTERİ PAZARYERİ EKRANI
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
              <button onClick={cycleTheme} className="p-2 rounded-xl border border-slate-300/30" title="Tema Değiştir">
                <Palette className="w-4 h-4" />
              </button>
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-xl border border-slate-300/30">
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-rose-500 border border-rose-300/40 text-xs font-bold">
                <LogOut className="w-3.5 h-3.5" /> Çıkış
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-6 pb-20">
          <Marketplace
            theme={theme}
            darkMode={darkMode}
            cardBg={cardBg}
            inputBg={inputBg}
            mutedText={mutedText}
            marketBusinesses={marketBusinesses}
            marketSearch={marketSearch}
            setMarketSearch={setMarketSearch}
            marketCat={marketCat}
            setMarketCat={setMarketCat}
            marketSort={marketSort}
            setMarketSort={setMarketSort}
            favorites={favorites}
            toggleFavorite={toggleFavorite}
            getBizRating={getBizRating}
            openShopForCustomer={openShopForCustomer}
            selectedBiz={selectedBiz}
            setSelectedBiz={setSelectedBiz}
            pubServices={pubServices}
            bookedSlots={bookedSlots}
            pubDate={pubDate}
            setPubDate={setPubDate}
            pubTime={pubTime}
            setPubTime={setPubTime}
            pubName={pubName}
            setPubName={setPubName}
            pubPhone={pubPhone}
            setPubPhone={setPubPhone}
            pubNote={pubNote}
            setPubNote={setPubNote}
            pubSuccess={pubSuccess}
            setPubSuccess={setPubSuccess}
            handlePublicBooking={handlePublicBooking}
            myAppointments={myAppointments}
            handleCancelCustomerAppointment={handleCancelCustomerAppointment}
            setReviewAppt={setReviewAppt}
            allReviews={allReviews}
            userEmail={session.user.email}
          />
        </main>
        {updateBanner}
      </div>
    )
  }

  // 5. İŞLETME ONAY KİLİDİ
  if (business && !checkSubscriptionValid(business)) {
    const waText = `Merhaba, KolayRandevu Pro aktivasyonu için yazıyorum. İşletme: ${business.business_name}, E-posta: ${session.user.email}`
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border shadow-xl p-8 text-center space-y-4">
          <Lock className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold">{business.is_active ? 'Abonelik Süresi Doldu' : 'Onay Bekliyor'}</h1>
          <a
            href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 rounded-xl text-sm"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp Aktivasyon
          </a>
          <button
            onClick={() => detectRoleAndLoad(session.user)}
            className="w-full bg-indigo-50 text-indigo-700 font-semibold py-2.5 rounded-xl text-xs flex justify-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Kontrol Et
          </button>
          <button onClick={() => supabase.auth.signOut()} className="text-xs text-slate-500">Çıkış Yap</button>
        </div>
        {updateBanner}
      </div>
    )
  }

  // 6. TRENDYOL PARTNER İŞLETME PANELİ (MODERN YÖNETİM)
  const navItems = [
    { id: 'overview', label: 'Genel Bakış', icon: BarChart3 },
    { id: 'appointments', label: 'Randevular', icon: Calendar },
    { id: 'services', label: `Hizmetler (${services.length})`, icon: Scissors },
    { id: 'recall', label: `Geri Çağırma (${customersSummary.length})`, icon: Users },
    { id: 'settings', label: 'Profil & Saatler', icon: Building2 },
  ]

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      {/* SOL KENAR MENÜSÜ */}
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
                <button
                  key={it.id}
                  onClick={() => setActiveTab(it.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                    activeTab === it.id ? `${theme.btn} text-white shadow-md` : mutedText
                  }`}
                >
                  <I className="w-4 h-4" />
                  {it.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-200/20">
          <button
            onClick={() => setQrModal(true)}
            className={`w-full py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition ${theme.btn}`}
          >
            <QrCode className="w-3.5 h-3.5" /> Müşteri QR Kodu
          </button>
          <button
            onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı:\n' + bookingLink) }}
            className={`w-full py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${theme.soft}`}
          >
            <Share2 className="w-3.5 h-3.5" /> Linki Kopyala
          </button>
          <button
            onClick={cycleTheme}
            className="w-full py-2 rounded-xl border border-slate-300/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <Palette className="w-3.5 h-3.5" /> {theme.name}
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="flex-1 py-2 rounded-xl border border-slate-300/30 text-xs flex justify-center gap-1"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Açık' : 'Koyu'}
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="flex-1 py-2 rounded-xl border border-rose-300/40 text-rose-500 text-xs flex justify-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
          <p className={`text-[10px] text-center ${mutedText}`}>v{appVersion}</p>
        </div>
      </aside>

      {/* MOBİL ÜST MENÜ */}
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

      {/* ANA İÇERİK */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl mx-auto w-full space-y-6 pb-24 md:pb-8">
        {loadingData && <p className="text-xs opacity-60">Senkronize ediliyor...</p>}

        <PartnerDashboard
          theme={theme}
          darkMode={darkMode}
          cardBg={cardBg}
          inputBg={inputBg}
          mutedText={mutedText}
          business={business}
          setBusiness={setBusiness}
          services={services}
          setServices={setServices}
          appointments={appointments}
          setAppointments={setAppointments}
          allReviews={allReviews}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          session={session}
          bookingLink={bookingLink}
          setQrModal={setQrModal}
          handleAddAppointment={handleAddAppointment}
          clientName={clientName}
          setClientName={setClientName}
          clientPhone={clientPhone}
          setClientPhone={setClientPhone}
          serviceName={serviceName}
          setServiceName={setServiceName}
          price={price}
          setPrice={setPrice}
          apptDate={apptDate}
          setApptDate={setApptDate}
          apptTime={apptTime}
          setApptTime={setApptTime}
          clientNote={clientNote}
          setClientNote={setClientNote}
          search={search}
          setSearch={setSearch}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          updateApptStatus={updateApptStatus}
          deleteAppointment={deleteAppointment}
          sendWhatsAppReminder={sendWhatsAppReminder}
          sendWhatsAppReceipt={sendWhatsAppReceipt}
          sendWhatsAppRecall={sendWhatsAppRecall}
          handleAddService={handleAddService}
          newSvcName={newSvcName}
          setNewSvcName={setNewSvcName}
          newSvcPrice={newSvcPrice}
          setNewSvcPrice={setNewSvcPrice}
          newSvcDuration={newSvcDuration}
          setNewSvcDuration={setNewSvcDuration}
          deleteService={deleteService}
          handleSaveSettings={handleSaveSettings}
          formBizName={formBizName}
          setFormBizName={setFormBizName}
          formCity={formCity}
          setFormCity={setFormCity}
          formCategory={formCategory}
          setFormCategory={setFormCategory}
          formDesc={formDesc}
          setFormDesc={setFormDesc}
          formPhone={formPhone}
          setFormPhone={setFormPhone}
          formIban={formIban}
          setFormIban={setFormIban}
          formIbanName={formIbanName}
          setFormIbanName={setFormIbanName}
          formDeposit={formDeposit}
          setFormDeposit={setFormDeposit}
          formWorkStart={formWorkStart}
          setFormWorkStart={setFormWorkStart}
          formWorkEnd={formWorkEnd}
          setFormWorkEnd={setFormWorkEnd}
          formClosedDays={formClosedDays}
          toggleClosedDay={toggleClosedDay}
          editAppt={editAppt}
          setEditAppt={setEditAppt}
          handleSaveEditAppt={handleSaveEditAppt}
          editSvc={editSvc}
          setEditSvc={setEditSvc}
          handleSaveEditSvc={handleSaveEditSvc}
        />
      </main>

      {/* QR KOD MODALI */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white text-slate-900 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <h3 className="text-lg font-black">{business?.business_name}</h3>
            <p className="text-xs text-slate-500">
              Bu QR kodu yazdırıp dükkan aynanıza veya camınıza yapıştırın; müşterileriniz kamerayı okutup anında çoklu sepetle randevu alsın!
            </p>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(bookingLink)}`}
              alt="Online Randevu QR Kodu"
              className="mx-auto rounded-2xl border border-slate-200 p-2 bg-white"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { navigator.clipboard.writeText(bookingLink); alert('Link kopyalandı!') }}
                className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}
              >
                Linki Kopyala
              </button>
              <button onClick={() => setQrModal(false)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBİL ALT MENÜ */}
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 border-t flex justify-around py-2 z-20 ${cardBg}`}>
        {navItems.map((it) => {
          const I = it.icon
          return (
            <button
              key={it.id}
              onClick={() => setActiveTab(it.id)}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${activeTab === it.id ? theme.accent : mutedText}`}
            >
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