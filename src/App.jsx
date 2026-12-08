import { useState, useEffect, useMemo } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import {
  Calendar, Clock, Check, MessageCircle, Trash2, LogOut,
  Plus, Scissors, Users, TrendingUp, AlertCircle,
  RotateCcw, Pencil, Lock, RefreshCw, Share2, Download
} from 'lucide-react'

const ADMIN_WHATSAPP = '905546966057'
const QUICK_TIMES = ['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30']

function BrandLogo({ size = 'md' }) {
  const box = size === 'lg' ? 'w-16 h-16 rounded-2xl' : 'w-10 h-10 rounded-xl'
  const icon = size === 'lg' ? 'w-8 h-8' : 'w-5 h-5'
  return (
    <div className={`${box} bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md relative shrink-0`}>
      <Scissors className={`${icon} -rotate-12`} />
      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center text-[8px] font-black text-slate-900">
        ✓
      </span>
    </div>
  )
}

function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getTomorrowISO() {
  const now = new Date()
  now.setDate(now.getDate() + 1)
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatPhoneForWA(phone) {
  let digits = String(phone).replace(/\D/g, '')
  if (digits.startsWith('0')) digits = '90' + digits.slice(1)
  else if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits
  return digits
}

function formatDateTR(iso) {
  if (!iso) return ''
  return iso.split('T')[0].split('-').reverse().join('.')
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [session, setSession] = useState(null)
  const [loadingAuth, setLoadingAuth] = useState(true)

  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [regBusinessName, setRegBusinessName] = useState('')
  const [authMsg, setAuthMsg] = useState({ type: '', text: '' })
  const [authSubmitting, setAuthSubmitting] = useState(false)

  const urlParams = new URLSearchParams(window.location.search)
  const publicUserId = urlParams.get('randevu')

  const [activeTab, setActiveTab] = useState('appointments')
  const [business, setBusiness] = useState(null)
  const [editingBizName, setEditingBizName] = useState(false)
  const [bizNameInput, setBizNameInput] = useState('')
  const [services, setServices] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loadingData, setLoadingData] = useState(false)

  const [appVersion, setAppVersion] = useState('')
  const [updateInfo, setUpdateInfo] = useState(null)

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

  const [pubBusiness, setPubBusiness] = useState(null)
  const [pubServices, setPubServices] = useState([])
  const [pubSelectedSvc, setPubSelectedSvc] = useState(null)
  const [pubName, setPubName] = useState('')
  const [pubPhone, setPubPhone] = useState('')
  const [pubDate, setPubDate] = useState(getTodayISO())
  const [pubTime, setPubTime] = useState('10:00')
  const [pubNote, setPubNote] = useState('')
  const [pubSuccess, setPubSuccess] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1600)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getAppVersion().then((v) => setAppVersion(v)).catch(() => {})
      const unsubscribe = window.electronAPI.onUpdateStatus((data) => {
        setUpdateInfo(data)
      })
      return unsubscribe
    }
  }, [])

  useEffect(() => {
    if (!isConfigured) { setLoadingAuth(false); return }
    if (publicUserId) { loadPublicData(publicUserId); return }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoadingAuth(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [publicUserId])

  async function loadPublicData(userId) {
    setLoadingAuth(true)
    try {
      const { data: biz } = await supabase.from('businesses').select('*').eq('id', userId).maybeSingle()
      const { data: svcs } = await supabase.from('services').select('*').eq('user_id', userId)
      setPubBusiness(biz)
      setPubServices(svcs || [])
    } finally {
      setLoadingAuth(false)
    }
  }

  async function handlePublicBooking(e) {
    e.preventDefault()
    if (!pubSelectedSvc) { alert('Lütfen bir hizmet seçin.'); return }
    const { error } = await supabase.from('appointments').insert({
      user_id: publicUserId,
      client_name: pubName.trim(),
      client_phone: pubPhone.trim(),
      service_name: pubSelectedSvc.name,
      price: pubSelectedSvc.price,
      appt_date: pubDate,
      appt_time: pubTime,
      notes: pubNote.trim(),
      status: 'pending'
    })
    if (error) { alert('Randevu oluşturulamadı: ' + error.message) } else { setPubSuccess(true) }
  }

  useEffect(() => {
    if (session?.user) { loadAllData(session.user) } else { setBusiness(null); setServices([]); setAppointments([]) }
  }, [session])

  function checkSubscriptionValid(biz) {
    if (!biz || !biz.is_active) return false
    if (biz.subscription_ends_at && new Date(biz.subscription_ends_at) <= new Date()) return false
    return true
  }

  async function loadAllData(user) {
    setLoadingData(true)
    try {
      let { data: biz } = await supabase.from('businesses').select('*').eq('id', user.id).maybeSingle()
      if (!biz) {
        const defaultName = user.user_metadata?.business_name || 'İşletmem'
        const { data: inserted } = await supabase.from('businesses').insert({ id: user.id, business_name: defaultName }).select().single()
        biz = inserted
      }
      setBusiness(biz)

      if (checkSubscriptionValid(biz)) {
        const [{ data: svcData }, { data: apptData }] = await Promise.all([
          supabase.from('services').select('*').order('created_at', { ascending: false }),
          supabase.from('appointments').select('*').order('appt_date', { ascending: true }).order('appt_time', { ascending: true }),
        ])
        setServices(svcData || [])
        setAppointments(apptData || [])
      } else {
        setServices([]); setAppointments([])
      }
    } finally { setLoadingData(false) }
  }

  async function handleAuth(e) {
    e.preventDefault()
    setAuthMsg({ type: '', text: '' })
    setAuthSubmitting(true)
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { data: { business_name: regBusinessName.trim() || 'İşletmem' } },
        })
        if (error) throw error
        if (data.user && !data.session) {
          setAuthMsg({ type: 'success', text: 'Kayıt başarılı! E-posta onay linkini kontrol edin.' })
          setIsRegister(false)
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) { setAuthMsg({ type: 'error', text: err.message || 'Bir hata oluştu.' }) }
    finally { setAuthSubmitting(false) }
  }

  async function saveBusinessName(e) {
    e.preventDefault()
    if (!business || !bizNameInput.trim()) return
    const { data, error } = await supabase
      .from('businesses')
      .update({ business_name: bizNameInput.trim() })
      .eq('id', business.id)
      .select()
      .single()
    if (!error && data) {
      setBusiness(data)
      setEditingBizName(false)
    }
  }

  async function handleAddAppointment(e) {
    e.preventDefault()
    const conflict = appointments.some((a) => a.appt_date === apptDate && a.appt_time === apptTime && a.status === 'pending')
    if (conflict) {
      const ok = confirm(`${formatDateTR(apptDate)} saat ${apptTime} için zaten bekleyen randevu var! Yine de ekleyelim mi?`)
      if (!ok) return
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
    if (!error && data) {
      setAppointments((prev) => prev.map((a) => (a.id === appt.id ? data : a)))
    }
  }

  async function deleteAppointment(id) {
    if (!confirm('Randevuyu silmek istediğinize emin misiniz?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (!error) setAppointments((prev) => prev.filter((a) => a.id !== id))
  }

  function sendWhatsAppReminder(appt) {
    const bizName = business?.business_name || 'İşletmemiz'
    const phoneWA = formatPhoneForWA(appt.client_phone)
    const msg = `Merhaba ${appt.client_name}, ${bizName} olarak ${formatDateTR(appt.appt_date)} tarihindeki saat ${appt.appt_time} '${appt.service_name}' randevunuzu hatırlatmak isteriz.`
    window.open(`https://wa.me/${phoneWA}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function sendWhatsAppRecall(customer) {
    const bizName = business?.business_name || 'İşletmemiz'
    const phoneWA = formatPhoneForWA(customer.phone)
    const msg = `Merhaba ${customer.name}, ${bizName} olarak sizi özledik! Bu haftaya özel randevu oluşturmak isterseniz bekleriz.`
    window.open(`https://wa.me/${phoneWA}?text=${encodeURIComponent(msg)}`, '_blank')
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
    return { todayCount, pendingCount, revenue }
  }, [appointments, today])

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

  const updateBanner = updateInfo && (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
      <div className="space-y-0.5">
        <p className="text-xs font-bold text-indigo-300">
          {updateInfo.status === 'available' && `Yeni Güncelleme Mevcut (v${updateInfo.version})`}
          {updateInfo.status === 'downloading' && `Güncelleme İndiriliyor... %${Math.round(updateInfo.percent || 0)}`}
          {updateInfo.status === 'downloaded' && 'Güncelleme Hazır! Yeniden başlatılıyor...'}
        </p>
        <p className="text-[11px] text-slate-300">
          {updateInfo.status === 'available' && 'Yeni özellikleri kullanmak için güncelleyin.'}
          {updateInfo.status === 'downloading' && 'Lütfen bekleyin, otomatik kurulacak.'}
          {updateInfo.status === 'downloaded' && 'Program birkaç saniye içinde açılacak.'}
        </p>
      </div>
      {updateInfo.status === 'available' && (
        <button
          onClick={() => {
            setUpdateInfo({ ...updateInfo, status: 'downloading', percent: 0 })
            window.electronAPI?.startDownload()
          }}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Güncelle
        </button>
      )}
    </div>
  )

  // AÇILIŞ ANİMASYONU (SPLASH SCREEN)
  if (showSplash && !publicUserId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-700 via-violet-700 to-slate-900 flex flex-col items-center justify-center p-6 text-white select-none">
        <div className="animate-bounce mb-4">
          <BrandLogo size="lg" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">KolayRandevu Pro</h1>
        <p className="text-indigo-200 text-sm mt-1">İşletmenizin Akıllı Randevu Asistanı</p>
        <div className="w-48 h-1.5 bg-white/20 rounded-full overflow-hidden mt-6">
          <div className="h-full bg-amber-400 rounded-full animate-pulse w-full" />
        </div>
        {appVersion && <span className="text-xs text-indigo-300 mt-4">Sürüm v{appVersion}</span>}
      </div>
    )
  }

  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-600 font-bold">İşletme bulunamadı.</div>

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2 flex flex-col items-center">
            <BrandLogo size="lg" />
            <h1 className="text-xl font-bold text-slate-900 pt-1">{pubBusiness.business_name}</h1>
            <p className="text-xs text-slate-500">Online Randevu Alma Paneli</p>
          </div>
          {pubSuccess ? (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center space-y-3">
              <Check className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="font-bold text-base">Randevu Talebiniz Alındı!</h2>
              <p className="text-xs">İşletme onayınız için en kısa sürede dönecektir.</p>
            </div>
          ) : (
            <form onSubmit={handlePublicBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Hizmet Seçin</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {pubServices.map((s) => (
                    <div key={s.id} onClick={() => setPubSelectedSvc(s)} className={`p-3 rounded-xl border text-xs flex justify-between items-center cursor-pointer transition ${pubSelectedSvc?.id === s.id ? 'border-indigo-600 bg-indigo-50 font-bold' : 'border-slate-200'}`}>
                      <span>{s.name}</span>
                      <span className="text-indigo-600 font-semibold">{Number(s.price).toLocaleString('tr-TR')} ₺</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Adınız Soyadınız</label>
                <input type="text" required placeholder="Ad Soyad" value={pubName} onChange={(e) => setPubName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Telefon Numaranız</label>
                <input type="tel" required placeholder="05XXXXXXXXX" value={pubPhone} onChange={(e) => setPubPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tarih</label>
                  <input type="date" required value={pubDate} onChange={(e) => setPubDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Saat</label>
                  <input type="time" required value={pubTime} onChange={(e) => setPubTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Özel Not (İsteğe Bağlı)</label>
                <input type="text" placeholder="Örn: Kısa kesim olsun" value={pubNote} onChange={(e) => setPubNote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl text-sm transition shadow-sm">Randevu Talebi Gönder</button>
            </form>
          )}
        </div>
      </div>
    )
  }

  if (!isConfigured) return <div className="min-h-screen flex items-center justify-center"><AlertCircle className="w-5 h-5 mr-2 text-rose-600" />Supabase ayarlarını kontrol edin.</div>
  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2 flex flex-col items-center">
            <BrandLogo size="lg" />
            <h1 className="text-2xl font-bold text-slate-900 pt-1">KolayRandevu Pro</h1>
            <p className="text-sm text-slate-500">{isRegister ? 'Ücretsiz hesap açın' : 'Giriş yapın'}</p>
          </div>
          {authMsg.text && <div className={`p-3.5 rounded-xl text-xs font-medium ${authMsg.type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{authMsg.text}</div>}
          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">İşletme Adı</label>
                <input type="text" required placeholder="Elit Kuaför" value={regBusinessName} onChange={(e) => setRegBusinessName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">E-posta</label>
              <input type="email" required placeholder="ornek@isletme.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Şifre</label>
              <input type="password" required minLength={6} placeholder="En az 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
            </div>
            <button type="submit" disabled={authSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition">{authSubmitting ? 'İşleniyor...' : isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}</button>
          </form>
          <div className="text-center text-xs text-slate-500">
            {isRegister ? 'Zaten hesabınız var mı?' : 'Henüz hesabınız yok mu?'}{' '}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setAuthMsg({ type: '', text: '' }) }} className="text-indigo-600 font-semibold hover:underline">{isRegister ? 'Giriş Yap' : 'Kayıt Ol'}</button>
          </div>
        </div>
        {updateBanner}
      </div>
    )
  }

  if (business && !checkSubscriptionValid(business)) {
    const isExpired = business.is_active && business.subscription_ends_at && new Date(business.subscription_ends_at) <= new Date()
    const waText = `Merhaba, KolayRandevu Pro aktivasyonu için yazıyorum. İşletme: ${business.business_name}, E-posta: ${session.user.email}`

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-indigo-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto"><Lock className="w-7 h-7" /></div>
          <h1 className="text-xl font-bold text-slate-900">{isExpired ? 'Süre Doldu' : 'Onay Bekliyor'}</h1>
          <a href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm transition">
            <MessageCircle className="w-4 h-4" /> WhatsApp ile Aktivasyon İste
          </a>
          <button onClick={() => loadAllData(session.user)} className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold py-2.5 rounded-xl text-xs transition"><RefreshCw className="w-3.5 h-3.5" /> Kontrol Et</button>
          <button onClick={() => supabase.auth.signOut()} className="w-full text-xs text-slate-500 hover:text-rose-600 py-1">Çıkış Yap</button>
        </div>
        {updateBanner}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              {editingBizName ? (
                <form onSubmit={saveBusinessName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={bizNameInput}
                    onChange={(e) => setBizNameInput(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-indigo-300 text-sm font-bold focus:outline-none"
                    autoFocus
                  />
                  <button type="submit" className="text-xs bg-indigo-600 text-white px-2.5 py-1 rounded-lg font-semibold">Kaydet</button>
                  <button type="button" onClick={() => setEditingBizName(false)} className="text-xs text-slate-500">İptal</button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-slate-900">{business?.business_name || 'İşletmem'}</h1>
                  <button
                    onClick={() => {
                      setBizNameInput(business?.business_name || '')
                      setEditingBizName(true)
                    }}
                    className="text-slate-400 hover:text-indigo-600"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {appVersion && (
                    <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                      v{appVersion}
                    </span>
                  )}
                </div>
              )}
              <p className="text-xs text-slate-500">{session.user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {business?.subscription_ends_at && (
              <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200">
                Lisans: {formatDateTR(business.subscription_ends_at)} tarihine kadar
              </span>
            )}
            <button onClick={() => { const link = `${window.location.origin}?randevu=${session.user.id}`; navigator.clipboard.writeText(link); alert('Randevu linki kopyalandı:\n\n' + link) }} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200 transition">
              <Share2 className="w-3.5 h-3.5" /> Randevu Linkini Kopyala
            </button>
            <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 px-3 py-1.5 rounded-lg border border-slate-200 transition">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 flex gap-2 border-t border-slate-100 pt-2">
          <button onClick={() => setActiveTab('appointments')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-b-2 transition ${activeTab === 'appointments' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Calendar className="w-4 h-4" /> Randevular
          </button>
          <button onClick={() => setActiveTab('services')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-b-2 transition ${activeTab === 'services' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Scissors className="w-4 h-4" /> Hizmetler ({services.length})
          </button>
          <button onClick={() => setActiveTab('recall')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-b-2 transition ${activeTab === 'recall' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Users className="w-4 h-4" /> Müşteri Geri Çağırma ({customersSummary.length})
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {loadingData && (
          <div className="text-xs text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 inline-block">
            Veriler senkronize ediliyor...
          </div>
        )}

        {activeTab === 'appointments' && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-medium">Bugünkü Randevular</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{stats.todayCount}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-medium">Bekleyen Randevu</p>
                <p className="text-3xl font-bold text-amber-600 mt-1">{stats.pendingCount}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-medium flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-emerald-600" /> Toplam Ciro</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{stats.revenue.toLocaleString('tr-TR')} ₺</p>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 mb-4">Yeni Randevu Ekle</h2>
                <form onSubmit={handleAddAppointment} className="space-y-4">
                  {services.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-indigo-600 mb-1">Hızlı Hizmet Seç</label>
                      <select defaultValue="" onChange={(e) => { const svc = services.find(s => s.id === e.target.value); if (svc) { setServiceName(svc.name); setPrice(String(svc.price)) } }} className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 text-sm focus:outline-none">
                        <option value="">-- Hizmet Seç --</option>
                        {services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.price} ₺)</option>)}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Müşteri Adı</label>
                    <input type="text" required placeholder="Ayşe Yılmaz" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Telefon</label>
                    <input type="tel" required placeholder="05XXXXXXXXX" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">İşlem</label>
                      <input type="text" required placeholder="Saç Kesimi" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Ücret (₺)</label>
                      <input type="number" required min="0" placeholder="750" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tarih</label>
                      <input type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Saat</label>
                      <input type="time" required value={apptTime} onChange={(e) => setApptTime(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Hızlı Saat Seç</label>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_TIMES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setApptTime(t)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                            apptTime === t
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Müşteri Notu / Özel İstek</label>
                    <input type="text" placeholder="Örn: Kısa kesim olsun" value={clientNote} onChange={(e) => setClientNote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                  </div>
                  <button type="submit" className="w-full flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition">
                    <Plus className="w-4 h-4" /> Randevuyu Kaydet
                  </button>
                </form>
              </section>

              <section className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-base font-bold text-slate-900">Randevular</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="text" placeholder="Ara..." value={search} onChange={(e) => setSearch(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none" />
                  </div>
                </div>

                {/* Hızlı Filtre Butonları */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {[
                    { key: 'all', label: 'Tümü' },
                    { key: 'today', label: 'Bugün' },
                    { key: 'tomorrow', label: 'Yarın' },
                    { key: 'pending', label: 'Bekleyenler' },
                    { key: 'completed', label: 'Tamamlananlar' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setFilterStatus(f.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        filterStatus === f.key
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredAppointments.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm border border-dashed rounded-xl">Randevu bulunamadı.</div>
                ) : (
                  <div className="space-y-3">
                    {filteredAppointments.map((a) => {
                      const isDone = a.status === 'completed'
                      return (
                        <div key={a.id} className={`p-4 rounded-xl border ${isDone ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`font-bold text-slate-900 ${isDone ? 'line-through text-slate-500' : ''}`}>{a.client_name}</span>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {isDone ? 'Tamamlandı' : 'Bekliyor'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                              <span><Calendar className="w-3.5 h-3.5 inline mr-1" />{formatDateTR(a.appt_date)}</span>
                              <span><Clock className="w-3.5 h-3.5 inline mr-1" />{a.appt_time}</span>
                              <span>{a.service_name}</span>
                              <span className="font-semibold text-slate-700">{Number(a.price).toLocaleString('tr-TR')} ₺</span>
                              <span>{a.client_phone}</span>
                            </div>
                            {a.notes && (
                              <div className="text-xs text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 mt-1 inline-block">
                                Not: {a.notes}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button onClick={() => sendWhatsAppReminder(a)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                              <MessageCircle className="w-3.5 h-3.5" /> Hatırlat
                            </button>
                            <button onClick={() => toggleStatus(a)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50">
                              {isDone ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />} {isDone ? 'Geri Al' : 'Geldi'}
                            </button>
                            <button onClick={() => deleteAppointment(a.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-4">Yeni Hizmet Ekle</h2>
              <form onSubmit={handleAddService} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Hizmet Adı</label>
                  <input type="text" required placeholder="Saç Kesimi" value={newSvcName} onChange={(e) => setNewSvcName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Fiyat (₺)</label>
                    <input type="number" required min="0" placeholder="500" value={newSvcPrice} onChange={(e) => setNewSvcPrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Süre (dk)</label>
                    <input type="number" required min="5" value={newSvcDuration} onChange={(e) => setNewSvcDuration(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none" />
                  </div>
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition">
                  + Hizmeti Kaydet
                </button>
              </form>
            </section>
            <section className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-4">Kayıtlı Hizmetler</h2>
              {services.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm border border-dashed rounded-xl">Henüz hizmet yok.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.map(s => (
                    <div key={s.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{s.name}</p>
                        <p className="text-xs text-slate-500">{Number(s.price).toLocaleString('tr-TR')} ₺ • {s.duration_min} dk</p>
                      </div>
                      <button onClick={() => deleteService(s.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'recall' && (
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">Müşteri Geri Çağırma Radarı</h2>
            {customersSummary.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm border border-dashed rounded-xl">Henüz müşteri yok.</div>
            ) : (
              <div className="space-y-3">
                {customersSummary.map(c => (
                  <div key={c.key} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{c.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.daysSince >= 30 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                          {c.daysSince <= 0 ? 'Bugün geldi' : `${c.daysSince} gün önce geldi`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">Tel: {c.phone} • Ziyaret: {c.visits} • Harcama: {c.totalSpent.toLocaleString('tr-TR')} ₺</p>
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
      </main>
      {updateBanner}
    </div>
  )
}