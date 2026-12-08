import { useState, useEffect, useMemo } from 'react'
import { supabase, isConfigured } from './supabaseClient'
import {
  Calendar, Clock, Check, MessageCircle, Trash2, LogOut,
  Plus, Scissors, Users, TrendingUp, AlertCircle,
  RotateCcw, Pencil, Lock, RefreshCw, Share2, Download,
  CreditCard, Copy, Building2
} from 'lucide-react'

const ADMIN_WHATSAPP = '905546966057'
const WORKING_HOURS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '13:00', '13:30', '14:00', '14:30', '15:00',
  '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00'
]

function BrandLogo({ size = 'md' }) {
  const box = size === 'lg' ? 'w-20 h-20 rounded-3xl' : 'w-10 h-10 rounded-xl'
  const icon = size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'
  return (
    <div className={`${box} bg-gradient-to-tr from-violet-600 via-indigo-600 to-amber-400 p-[2px] shadow-xl shadow-indigo-500/20 relative shrink-0`}>
      <div className="w-full h-full bg-slate-950 rounded-[inherit] flex items-center justify-center text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-transparent" />
        <Scissors className={`${icon} -rotate-12 text-amber-400 relative z-10`} />
        <span className="absolute bottom-1 right-1.5 text-[9px] font-black tracking-widest text-indigo-300">PRO</span>
      </div>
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
  const [services, setServices] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loadingData, setLoadingData] = useState(false)

  const [editBizModal, setEditBizModal] = useState(false)
  const [formBizName, setFormBizName] = useState('')
  const [formIban, setFormIban] = useState('')
  const [formIbanName, setFormIbanName] = useState('')
  const [formDeposit, setFormDeposit] = useState('150')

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
  const [pubAppointments, setPubAppointments] = useState([])
  const [pubSelectedSvc, setPubSelectedSvc] = useState(null)
  const [pubName, setPubName] = useState('')
  const [pubPhone, setPubPhone] = useState('')
  const [pubDate, setPubDate] = useState(getTodayISO())
  const [pubTime, setPubTime] = useState('')
  const [pubNote, setPubNote] = useState('')
  const [pubCopiedIban, setPubCopiedIban] = useState(false)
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
      const [{ data: biz }, { data: svcs }, { data: appts }] = await Promise.all([
        supabase.from('businesses').select('*').eq('id', userId).maybeSingle(),
        supabase.from('services').select('*').eq('user_id', userId),
        supabase.from('appointments').select('appt_date, appt_time, status').eq('user_id', userId)
      ])
      setPubBusiness(biz)
      setPubServices(svcs || [])
      setPubAppointments(appts || [])
    } finally {
      setLoadingAuth(false)
    }
  }

  const bookedTimesOnPubDate = useMemo(() => {
    return pubAppointments
      .filter((a) => a.appt_date === pubDate && a.status === 'pending')
      .map((a) => a.appt_time)
  }, [pubAppointments, pubDate])

  async function handlePublicBooking(e) {
    e.preventDefault()
    if (!pubSelectedSvc) { alert('Lütfen bir hizmet seçin.'); return }
    if (!pubTime) { alert('Lütfen uygun bir saat seçin.'); return }

    const { error } = await supabase.from('appointments').insert({
      user_id: publicUserId,
      client_name: pubName.trim(),
      client_phone: pubPhone.trim(),
      service_name: pubSelectedSvc.name,
      price: pubSelectedSvc.price,
      appt_date: pubDate,
      appt_time: pubTime,
      notes: `${pubNote.trim() ? pubNote.trim() + ' | ' : ''}Kapora: ${pubBusiness?.deposit_price || 0} TL IBAN'a gönderildi bildirildi`,
      status: 'pending'
    })
    if (error) { alert('Hata: ' + error.message) } else { setPubSuccess(true) }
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
      setFormBizName(biz.business_name || '')
      setFormIban(biz.iban || '')
      setFormIbanName(biz.iban_name || '')
      setFormDeposit(String(biz.deposit_price || 150))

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

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!business) return
    const { data, error } = await supabase.from('businesses').update({
      business_name: formBizName.trim(),
      iban: formIban.trim(),
      iban_name: formIbanName.trim(),
      deposit_price: Number(formDeposit) || 0
    }).eq('id', business.id).select().single()

    if (!error && data) {
      setBusiness(data)
      setEditBizModal(false)
      alert('İşletme ve IBAN bilgileri güncellendi!')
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

  // SİNEMATİK AÇILIŞ ANİMASYONU
  if (showSplash && !publicUserId) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white select-none relative overflow-hidden">
        {/* NVİDİA TARZI SÜRÜKLENEBİLİR ÜST BANT */}
        <div style={{ WebkitAppRegion: 'drag' }} className="absolute top-0 left-0 w-full h-9 z-50" />
        
        <div className="absolute w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse -top-20 -left-20" />
        <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse -bottom-20 -right-20" />
        
        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="animate-bounce">
            <BrandLogo size="lg" />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-3xl font-black tracking-wider bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
              KolayRandevu Pro
            </h1>
            <p className="text-xs font-medium tracking-widest text-amber-400 uppercase">
              Akıllı İşletme Yönetim Sistemi
            </p>
          </div>

          <div className="w-56 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-6 p-0.5 border border-slate-700">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 rounded-full animate-pulse w-full" />
          </div>
          {appVersion && <span className="text-[10px] text-slate-500">Sürüm v{appVersion}</span>}
        </div>
      </div>
    )
  }

  // MÜŞTERİ CANLI RANDEVU & IBAN KAPORA EKRANI
  if (publicUserId) {
    if (loadingAuth) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>
    if (!pubBusiness) return <div className="min-h-screen flex items-center justify-center text-rose-600 font-bold">İşletme bulunamadı.</div>

    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        {/* ÜST SÜRÜKLEME ÇUBUĞU */}
        <div style={{ WebkitAppRegion: 'drag' }} className="h-9 w-full bg-white flex items-center px-4 border-b border-slate-100 select-none text-[11px] font-bold text-slate-400 gap-2 sticky top-0 z-50">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>KolayRandevu Pro • Müşteri Randevu Paneli</span>
        </div>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2 flex flex-col items-center">
              <BrandLogo size="lg" />
              <h1 className="text-2xl font-black text-slate-900 pt-1">{pubBusiness.business_name}</h1>
              <p className="text-xs text-slate-500 font-medium">Canlı Randevu & Kapora Onay Paneli</p>
            </div>

            {pubSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center space-y-3">
                <Check className="w-12 h-12 text-emerald-600 mx-auto" />
                <h2 className="font-bold text-lg">Randevu Talebiniz Alındı!</h2>
                <p className="text-xs text-emerald-700">
                  Kapora ödemeniz kontrol edildikten sonra randevunuz onaylanacak ve WhatsApp üzerinden teyit edilecektir.
                </p>
                <button onClick={() => { setPubSuccess(false); setPubTime('') }} className="text-xs font-bold text-emerald-700 underline mt-2">
                  Yeni Randevu Al
                </button>
              </div>
            ) : (
              <form onSubmit={handlePublicBooking} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Hizmet Seçin</label>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {pubServices.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setPubSelectedSvc(s)}
                        className={`p-3 rounded-2xl border text-xs flex justify-between items-center cursor-pointer transition ${
                          pubSelectedSvc?.id === s.id
                            ? 'border-indigo-600 bg-indigo-50/70 font-bold shadow-sm'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{s.name} ({s.duration_min} dk)</span>
                        <span className="text-indigo-600 font-bold">{Number(s.price).toLocaleString('tr-TR')} ₺</span>
                      </div>
                    ))}
                  </div>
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
                  <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-50 rounded-2xl border border-slate-200">
                    {WORKING_HOURS.map((t) => {
                      const isBooked = bookedTimesOnPubDate.includes(t)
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
                </div>

                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Adınız Soyadınız</label>
                      <input type="text" required placeholder="Ayşe Yılmaz" value={pubName} onChange={(e) => setPubName(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Telefon Numaranız</label>
                      <input type="tel" required placeholder="05XXXXXXXXX" value={pubPhone} onChange={(e) => setPubPhone(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                </div>

                {pubBusiness?.iban && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <CreditCard className="w-4 h-4 text-amber-700" />
                      <span>Ön Ödeme (Kapora) Bilgileri</span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      Randevunun kesinleşmesi için lütfen <span className="font-bold underline">{pubBusiness.deposit_price || 150} TL</span> kaporayı aşağıdaki IBAN'a gönderin:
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

                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-2xl text-sm transition shadow-lg shadow-indigo-600/20">
                  Kaporayı Gönderdim, Randevuyu Onayla
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (!isConfigured) return <div className="min-h-screen flex items-center justify-center">Supabase ayarlarını kontrol edin.</div>
  if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>

  // GİRİŞ / KAYIT EKRANI (NVİDİA STİLİ SÜRÜKLEME ÇUBUKLU)
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {/* NVİDİA STİLİ BEYAZ SÜRÜKLEME BANTI */}
        <div 
          style={{ WebkitAppRegion: 'drag' }} 
          className="h-9 w-full bg-white flex items-center px-4 border-b border-slate-100 select-none text-[11px] font-bold text-slate-400 gap-2 sticky top-0 z-50"
        >
          <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
          <span>KolayRandevu Pro</span>
        </div>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
            <div className="text-center space-y-2 flex flex-col items-center">
              <BrandLogo size="lg" />
              <h1 className="text-2xl font-black text-slate-900 pt-1">KolayRandevu Pro</h1>
              <p className="text-sm text-slate-500">{isRegister ? 'İşletmeniz için hesap açın' : 'Yönetim paneline giriş yapın'}</p>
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
              <button type="submit" disabled={authSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-md">{authSubmitting ? 'İşleniyor...' : isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}</button>
            </form>
            <div className="text-center text-xs text-slate-500">
              {isRegister ? 'Zaten hesabınız var mı?' : 'Henüz hesabınız yok mu?'}{' '}
              <button type="button" onClick={() => { setIsRegister(!isRegister); setAuthMsg({ type: '', text: '' }) }} className="text-indigo-600 font-semibold hover:underline">{isRegister ? 'Giriş Yap' : 'Kayıt Ol'}</button>
            </div>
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
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div style={{ WebkitAppRegion: 'drag' }} className="h-9 w-full bg-white flex items-center px-4 border-b border-slate-100 select-none text-[11px] font-bold text-slate-400 gap-2 sticky top-0 z-50">
          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          <span>KolayRandevu Pro • Lisans Onayı</span>
        </div>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto"><Lock className="w-7 h-7" /></div>
            <h1 className="text-xl font-bold text-slate-900">{isExpired ? 'Süre Doldu' : 'Onay Bekliyor'}</h1>
            <a href={`https://wa.me/${formatPhoneForWA(ADMIN_WHATSAPP)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm transition">
              <MessageCircle className="w-4 h-4" /> WhatsApp ile Aktivasyon İste
            </a>
            <button onClick={() => loadAllData(session.user)} className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold py-2.5 rounded-xl text-xs transition"><RefreshCw className="w-3.5 h-3.5" /> Kontrol Et</button>
            <button onClick={() => supabase.auth.signOut()} className="w-full text-xs text-slate-500 hover:text-rose-600 py-1">Çıkış Yap</button>
          </div>
        </div>
        {updateBanner}
      </div>
    )
  }

  // ANA İŞLETME PANELİ (TAM NVİDİA BEYAZ SÜRÜKLEME BANTLI)
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* NVİDİA TARZI SÜRÜKLENEBİLİR ÜST BEYAZ BANT */}
      <div 
        style={{ WebkitAppRegion: 'drag' }} 
        className="h-9 w-full bg-white flex items-center px-4 border-b border-slate-100 select-none text-[11px] font-bold text-slate-400 gap-2 sticky top-0 z-50"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        <span>KolayRandevu Pro • İşletme Yönetim Paneli</span>
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-9 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-slate-900">{business?.business_name || 'İşletmem'}</h1>
                <button
                  onClick={() => setEditBizModal(true)}
                  className="text-xs bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 px-2 py-0.5 rounded-lg border border-slate-200 transition flex items-center gap-1 font-semibold"
                >
                  <Pencil className="w-3 h-3" /> Ayarlar / IBAN
                </button>
                {appVersion && (
                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                    v{appVersion}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{session.user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {business?.subscription_ends_at && (
              <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200">
                Lisans: {formatDateTR(business.subscription_ends_at)} tarihine kadar
              </span>
            )}
            <button onClick={() => { const link = `${window.location.origin}?randevu=${session.user.id}`; navigator.clipboard.writeText(link); alert('Online Randevu Linkiniz Kopyalandı! Bu linki müşterilerinize atabilir veya Instagram profilinize koyabilirsiniz:\n\n' + link) }} className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2 rounded-xl border border-indigo-200 transition shadow-sm">
              <Share2 className="w-3.5 h-3.5" /> Randevu Linkini Kopyala
            </button>
            <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 px-3 py-2 rounded-xl border border-slate-200 transition">
              <LogOut className="w-3.5 h-3.5" /> Çıkış
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 flex gap-2 border-t border-slate-100 pt-1.5">
          <button onClick={() => setActiveTab('appointments')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition ${activeTab === 'appointments' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Calendar className="w-4 h-4" /> Randevular
          </button>
          <button onClick={() => setActiveTab('services')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition ${activeTab === 'services' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Scissors className="w-4 h-4" /> Hizmetler ({services.length})
          </button>
          <button onClick={() => setActiveTab('recall')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition ${activeTab === 'recall' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Users className="w-4 h-4" /> Müşteri Geri Çağırma ({customersSummary.length})
          </button>
        </div>
      </header>

      {/* İŞLETME & IBAN AYARLARI MODALİ */}
      {editBizModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" /> İşletme & IBAN / Kapora Ayarları
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">İşletme Adı</label>
                <input type="text" required value={formBizName} onChange={(e) => setFormBizName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Hesap Sahibi Adı Soyadı</label>
                <input type="text" placeholder="Örn: Arda Türkmen" value={formIbanName} onChange={(e) => setFormIbanName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">IBAN Numaranız</label>
                <input type="text" placeholder="TR..." value={formIban} onChange={(e) => setFormIban(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Talep Edilen Kapora Tutarı (₺)</label>
                <input type="number" min="0" value={formDeposit} onChange={(e) => setFormDeposit(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition">Kaydet</button>
                <button type="button" onClick={() => setEditBizModal(false)} className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl text-xs transition">İptal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6 flex-1">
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
                      {['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30'].map((t) => (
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