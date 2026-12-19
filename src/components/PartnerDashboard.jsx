import { useState, useMemo } from 'react'
import {
  Calendar, Clock, Check, MessageCircle, Trash2, Plus,
  Scissors, Users, TrendingUp, RotateCcw, Download,
  Building2, Search, FileSpreadsheet, Star, FileText,
  X, QrCode, Pencil, Share2, CheckCircle2
} from 'lucide-react'
import {
  CATEGORIES,
  DAY_LABELS,
  formatDateTR,
  formatMoney,
  exportAppointmentsCSV,
  openWA,
  formatPhoneForWA,
  getTodayISO,
  getTomorrowISO,
  isValidTRPhone,
  generateSlots,
  toISO
} from '../utils'

export default function PartnerDashboard({
  theme,
  darkMode,
  cardBg,
  inputBg,
  mutedText,
  business,
  setBusiness,
  services,
  setServices,
  appointments,
  setAppointments,
  allReviews,
  activeTab,
  setActiveTab,
  session,
  bookingLink,
  setQrModal,
  handleAddAppointment,
  clientName,
  setClientName,
  clientPhone,
  setClientPhone,
  serviceName,
  setServiceName,
  price,
  setPrice,
  apptDate,
  setApptDate,
  apptTime,
  setApptTime,
  clientNote,
  setClientNote,
  search,
  setSearch,
  filterStatus,
  setFilterStatus,
  updateApptStatus,
  deleteAppointment,
  sendWhatsAppReminder,
  sendWhatsAppReceipt,
  sendWhatsAppRecall,
  handleAddService,
  newSvcName,
  setNewSvcName,
  newSvcPrice,
  setNewSvcPrice,
  newSvcDuration,
  setNewSvcDuration,
  deleteService,
  handleSaveSettings,
  formBizName,
  setFormBizName,
  formCity,
  setFormCity,
  formCategory,
  setFormCategory,
  formDesc,
  setFormDesc,
  formPhone,
  setFormPhone,
  formIban,
  setFormIban,
  formIbanName,
  setFormIbanName,
  formDeposit,
  setFormDeposit,
  formWorkStart,
  setFormWorkStart,
  formWorkEnd,
  setFormWorkEnd,
  formClosedDays,
  toggleClosedDay,
  editAppt,
  setEditAppt,
  handleSaveEditAppt,
  editSvc,
  setEditSvc,
  handleSaveEditSvc,
  handleDeleteApptHard,
}) {
  const [selectedDayPill, setSelectedDayPill] = useState('')
  const today = getTodayISO()
  const tomorrow = getTomorrowISO()

  // 1. Özet İstatistikler & Gelir Dağılımı
  const stats = useMemo(() => {
    const valid = appointments.filter((a) => a.status !== 'cancelled')
    const completed = appointments.filter((a) => a.status === 'completed')
    const revenue = completed.reduce((s, a) => s + Number(a.price || 0), 0)

    const svcCount = new Map()
    const svcRev = new Map()
    valid.forEach((a) => {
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

    const breakdown = Array.from(svcRev.entries())
      .map(([name, total]) => ({
        name,
        total,
        pct: revenue > 0 ? Math.round((total / revenue) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)

    const approvalRate = valid.length > 0 ? Math.round((completed.length / valid.length) * 100) : 100

    return {
      todayCount: appointments.filter((a) => a.appt_date === today && a.status !== 'cancelled').length,
      pendingCount: appointments.filter((a) => a.status === 'pending').length,
      revenue,
      topService,
      breakdown,
      approvalRate,
      totalCount: valid.length,
    }
  }, [appointments, today])

  // 2. 7 Günlük Mini Takvim Rozetleri
  const next7Days = useMemo(() => {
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

  // 3. Sıradaki Randevun
  const nextAppt = useMemo(() => {
    const nowTime = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`
    return appointments.find(
      (a) => a.status === 'pending' && (a.appt_date > today || (a.appt_date === today && a.appt_time >= nowTime))
    ) || null
  }, [appointments, today])

  // 4. 7 Günlük Grafik
  const chartDays = useMemo(() => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const iso = toISO(d)
      const total = appointments
        .filter((a) => a.appt_date === iso && a.status === 'completed')
        .reduce((s, a) => s + Number(a.price || 0), 0)
      days.push({
        iso,
        label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`,
        total,
      })
    }
    const max = Math.max(...days.map((d) => d.total), 1)
    return days.map((d) => ({ ...d, pct: Math.round((d.total / max) * 100) }))
  }, [appointments])

  // 5. Filtrelenmiş Randevular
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

  // 6. Müşteri Geri Çağırma & Güvenilirlik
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

  return (
    <div className="space-y-6">
      {/* ==================== 1. GENEL BAKIŞ & RAPORLAR ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-xl font-black">Trendyol Partner Özeti</h2>
              <p className={`text-xs ${mutedText}`}>İşletmenizin anlık doluluk ve ciro performansı</p>
            </div>
            <button
              onClick={() => exportAppointmentsCSV(appointments)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition"
            >
              <FileSpreadsheet className="w-4 h-4" /> Excel (CSV) İndir
            </button>
          </div>

          {/* Sıradaki Randevu Kartı */}
          {nextAppt && (
            <div className={`bg-gradient-to-r ${theme.grad} text-white p-5 rounded-3xl shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                  ⏰ Sıradaki Müşterin
                </span>
                <h3 className="text-lg font-black">{nextAppt.client_name} • {nextAppt.service_name}</h3>
                <p className="text-xs text-white/85">
                  📅 {formatDateTR(nextAppt.appt_date)} — ⏰ {nextAppt.appt_time} • 💰 {formatMoney(nextAppt.price)} • 📞 {nextAppt.client_phone}
                </p>
              </div>
              <button
                onClick={() => sendWhatsAppReminder(nextAppt)}
                className="bg-white text-slate-900 font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm hover:bg-slate-100 flex items-center gap-1.5 shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp Hatırlat
              </button>
            </div>
          )}

          {/* 4 Özet Kartı */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <p className={`text-xs ${mutedText}`}>Bugünkü Randevular</p>
              <p className="text-3xl font-black mt-1">{stats.todayCount}</p>
            </div>
            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <p className={`text-xs ${mutedText}`}>Bekleyen Onay</p>
              <p className="text-3xl font-black text-amber-500 mt-1">{stats.pendingCount}</p>
            </div>
            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <p className={`text-xs ${mutedText}`}>Toplam Ciro</p>
              <p className="text-3xl font-black text-emerald-500 mt-1">{formatMoney(stats.revenue)}</p>
            </div>
            <div className={`p-5 rounded-2xl border ${cardBg}`}>
              <p className={`text-xs ${mutedText}`}>Onay / Doluluk Oranı</p>
              <p className={`text-3xl font-black mt-1 ${theme.accent}`}>%{stats.approvalRate}</p>
            </div>
          </div>

          {/* İki Kolon: 7 Günlük Grafik + Hizmet Gelir Dağılımı */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className={`w-4 h-4 ${theme.accent}`} /> Son 7 Günlük Kazanç
                </h3>
                <span className={`text-[11px] ${mutedText}`}>Onaylı Ciro</span>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-40 pt-2">
                {chartDays.map((d) => (
                  <div key={d.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold opacity-70">{d.total > 0 ? `${d.total}₺` : ''}</span>
                    <div className="w-full max-w-[38px] bg-slate-500/15 rounded-xl h-24 flex items-end overflow-hidden">
                      <div
                        style={{ height: `${Math.max(d.pct, d.total > 0 ? 12 : 4)}%` }}
                        className={`w-full bg-gradient-to-t ${theme.bar} rounded-xl transition-all duration-500`}
                      />
                    </div>
                    <span className={`text-[10px] ${mutedText}`}>{d.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Scissors className={`w-4 h-4 ${theme.accent}`} /> Hizmet Gelir Dağılımı
              </h3>
              {stats.breakdown.length === 0 ? (
                <p className={`text-xs ${mutedText} py-10 text-center`}>Henüz onaylanan işlem yok.</p>
              ) : (
                <div className="space-y-3 pt-2">
                  {stats.breakdown.map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{item.name}</span>
                        <span>{formatMoney(item.total)} (%{item.pct})</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-500/15 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${item.pct}%` }}
                          className={`h-full bg-gradient-to-r ${theme.bar} rounded-full`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. RANDEVULAR & 7 GÜNLÜK TAKVİM ==================== */}
      {activeTab === 'appointments' && (
        <div className="space-y-5">
          {/* 7 Günlük Mini Takvim Şeridi */}
          <div className={`p-3 rounded-2xl border flex gap-2 overflow-x-auto ${cardBg}`}>
            <button
              onClick={() => setSelectedDayPill('')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                selectedDayPill === '' ? `${theme.btn} text-white` : 'bg-slate-500/10'
              }`}
            >
              Tüm Günler
            </button>
            {next7Days.map((d) => (
              <button
                key={d.iso}
                onClick={() => setSelectedDayPill(d.iso)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
                  selectedDayPill === d.iso ? `${theme.btn} text-white` : 'bg-slate-500/10'
                }`}
              >
                <span>{d.label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px]">{d.count}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sol: Yeni Randevu Ekleme Formu */}
            <section className={`lg:col-span-4 p-5 rounded-3xl border ${cardBg}`}>
              <h2 className="font-bold mb-4">Yeni Randevu Ekle</h2>
              <form onSubmit={handleAddAppointment} className="space-y-3">
                {services.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const s = services.find((x) => x.id === e.target.value)
                      if (s) { setServiceName(s.name); setPrice(String(s.price)) }
                    }}
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  >
                    <option value="">-- Hızlı Hizmet Seç --</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({formatMoney(s.price)})</option>)}
                  </select>
                )}
                <input
                  type="text"
                  required
                  placeholder="Müşteri Adı Soyadı"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                />
                <input
                  type="tel"
                  required
                  placeholder="Telefon (05XX...)"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="İşlem"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="Ücret (₺)"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                  <input
                    type="time"
                    required
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {['09:30', '10:30', '11:30', '13:00', '14:00', '15:30', '17:00', '18:30'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setApptTime(t)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition ${
                        apptTime === t ? `${theme.btn} text-white border-transparent` : 'border-slate-300/30'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Müşteri Notu (İsteğe bağlı)"
                  value={clientNote}
                  onChange={(e) => setClientNote(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                />
                <button
                  type="submit"
                  className={`w-full text-white font-bold py-2.5 rounded-xl text-xs flex justify-center items-center gap-1 transition shadow-sm ${theme.btn}`}
                >
                  <Plus className="w-4 h-4" /> Randevuyu Kaydet
                </button>
              </form>
            </section>

            {/* Sağ: Randevu Listesi */}
            <section className={`lg:col-span-8 p-5 rounded-3xl border space-y-4 ${cardBg}`}>
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-bold">Randevu Listesi ({filteredAppointments.length})</h2>
                <input
                  type="text"
                  placeholder="Müşteri veya hizmet ara..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-3 py-1.5 rounded-lg border text-xs focus:outline-none ${inputBg}`}
                />
              </div>

              {/* Hızlı Filtre Butonları */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['all', 'Tümü'],
                  ['today', 'Bugün'],
                  ['tomorrow', 'Yarın'],
                  ['pending', 'Bekleyen'],
                  ['completed', 'Onaylı'],
                  ['cancelled', 'Gelmedi / İptal'],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => setFilterStatus(k)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      filterStatus === k ? `${theme.btn} text-white` : 'bg-slate-500/10'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredAppointments.length === 0 ? (
                  <p className={`text-center py-10 text-xs ${mutedText}`}>Kriterlere uygun randevu bulunamadı.</p>
                ) : (
                  filteredAppointments.map((a) => {
                    const isDone = a.status === 'completed'
                    const isCan = a.status === 'cancelled'
                    return (
                      <div
                        key={a.id}
                        className="p-4 rounded-2xl border border-slate-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className={`font-bold ${isDone || isCan ? 'line-through opacity-60' : ''}`}>
                            {a.client_name}
                            <span
                              className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                isDone
                                  ? 'bg-emerald-500/20 text-emerald-500'
                                  : isCan
                                  ? 'bg-rose-500/20 text-rose-500'
                                  : 'bg-amber-500/20 text-amber-500'
                              }`}
                            >
                              {isDone ? 'Onaylandı' : isCan ? 'Gelmedi' : 'Bekliyor'}
                            </span>
                          </p>
                          <p className={`text-xs ${mutedText}`}>
                            📅 {formatDateTR(a.appt_date)} • ⏰ {a.appt_time} • ✂️ {a.service_name} • <span className="font-bold text-emerald-500">{formatMoney(a.price)}</span> • 📞 {a.client_phone}
                          </p>
                          {a.notes && (
                            <p className="text-[11px] text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-lg inline-block">
                              Not: {a.notes}
                            </p>
                          )}
                        </div>

                        {/* Aksiyon Butonları */}
                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          <button
                            onClick={() => sendWhatsAppReceipt(a)}
                            className={`px-2.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1 ${theme.btn}`}
                            title="Onay Fişi Gönder"
                          >
                            <FileText className="w-3.5 h-3.5" /> Fiş
                          </button>
                          <button
                            onClick={() => sendWhatsAppReminder(a)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> Hatırlat
                          </button>
                          <button
                            onClick={() => setEditAppt({ ...a })}
                            className="p-1.5 rounded-lg border border-slate-300/40 hover:bg-slate-500/10"
                            title="Düzenle"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => updateApptStatus(a, isDone ? 'pending' : 'completed')}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300/40 text-xs font-bold flex items-center gap-1 hover:bg-slate-500/10"
                          >
                            {isDone ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                            {isDone ? 'Geri' : 'Onayla'}
                          </button>
                          {a.status === 'pending' && (
                            <button
                              onClick={() => updateApptStatus(a, 'cancelled')}
                              className="px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-600 hover:bg-amber-50 text-xs font-bold flex items-center gap-1"
                              title="Gelmedi Olarak İşaretle"
                            >
                              <X className="w-3.5 h-3.5" /> Gelmedi
                            </button>
                          )}
                          <button
                            onClick={() => deleteAppointment(a.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* ==================== 3. HİZMETLER ==================== */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddService} className={`lg:col-span-4 p-5 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="font-bold">Yeni Hizmet Ekle</h2>
            <input
              type="text"
              required
              placeholder="Hizmet Adı (Örn: Saç Boyama)"
              value={newSvcName}
              onChange={(e) => setNewSvcName(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min="0"
                placeholder="Fiyat (₺)"
                value={newSvcPrice}
                onChange={(e) => setNewSvcPrice(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
              <input
                type="number"
                required
                min="5"
                placeholder="Süre (dk)"
                value={newSvcDuration}
                onChange={(e) => setNewSvcDuration(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
            <button
              type="submit"
              className={`w-full text-white font-bold py-2.5 rounded-xl text-xs transition ${theme.btn}`}
            >
              + Hizmeti Kaydet
            </button>
          </form>

          <div className={`lg:col-span-8 p-5 rounded-3xl border grid grid-cols-1 sm:grid-cols-2 gap-3 ${cardBg}`}>
            {services.length === 0 ? (
              <p className={`text-xs ${mutedText} col-span-2 py-8 text-center`}>Henüz kayıtlı hizmet yok.</p>
            ) : (
              services.map((s) => (
                <div key={s.id} className="p-4 rounded-2xl border border-slate-200/40 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className={`text-xs ${mutedText}`}>{formatMoney(s.price)} • {s.duration_min} dk</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditSvc({ ...s })}
                      className="p-1.5 opacity-70 hover:opacity-100 rounded-lg hover:bg-slate-500/10"
                      title="Düzenle"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteService(s.id)}
                      className="text-rose-500 p-1.5 hover:bg-rose-500/10 rounded-lg"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ==================== 4. GERİ ÇAĞIRMA & GÜVENİLİRLİK ==================== */}
      {activeTab === 'recall' && (
        <section className={`p-5 rounded-3xl border space-y-3 ${cardBg}`}>
          <div>
            <h2 className="font-bold">Müşteri Geri Çağırma & Güvenilirlik</h2>
            <p className={`text-xs ${mutedText}`}>Gelmeyen müşterileri tespit edin ve uzun süredir gelmeyenleri davet edin</p>
          </div>

          {customersSummary.length === 0 ? (
            <p className={`text-xs ${mutedText} py-8 text-center`}>Müşteri verisi yok.</p>
          ) : (
            <div className="space-y-3">
              {customersSummary.map((c) => (
                <div
                  key={c.key}
                  className="p-4 rounded-2xl border border-slate-200/40 flex flex-wrap justify-between items-center gap-3"
                >
                  <div>
                    <p className="font-bold">
                      {c.name}
                      <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        c.daysSince >= 30 ? 'bg-rose-500/20 text-rose-500' : 'bg-indigo-500/15 text-indigo-400'
                      }`}>
                        {c.daysSince === 0 ? 'Bugün geldi' : `${c.daysSince} gün önce`}
                      </span>
                      {c.noShows > 0 && (
                        <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 font-bold">
                          ⚠️ {c.noShows} kez randevuya gelmedi
                        </span>
                      )}
                    </p>
                    <p className={`text-xs ${mutedText} mt-0.5`}>
                      📞 {c.phone} • {c.visits} randevu • Toplam Harcama: {formatMoney(c.totalSpent)}
                    </p>
                  </div>
                  <button
                    onClick={() => sendWhatsAppRecall(c)}
                    className={`px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 transition ${theme.btn}`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp ile Davet Et
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== 5. AYARLAR & SAATLER & IBAN ==================== */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className={`max-w-xl p-6 rounded-3xl border space-y-3.5 ${cardBg}`}>
          <h2 className="font-bold flex items-center gap-2">
            <Building2 className={`w-5 h-5 ${theme.accent}`} /> İşletme Vitrini, Saatler & IBAN
          </h2>

          <div>
            <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İşletme Adı</label>
            <input
              type="text"
              required
              value={formBizName}
              onChange={(e) => setFormBizName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İl / İlçe</label>
              <input
                type="text"
                placeholder="İstanbul / Kadıköy"
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Kategori</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              >
                {CATEGORIES.filter((c) => c !== 'Tümü' && c !== '❤️ Favoriler').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>İşletme WhatsApp Tel</label>
              <input
                type="tel"
                placeholder="05XX XXX XX XX"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Kısa Tanıtım</label>
              <input
                type="text"
                placeholder="10 yıllık tecrübe..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/20">
            <div>
              <label className={`text-[11px] font-semibold ${mutedText}`}>Açılış Saati</label>
              <input
                type="time"
                value={formWorkStart}
                onChange={(e) => setFormWorkStart(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`text-[11px] font-semibold ${mutedText}`}>Kapanış Saati</label>
              <input
                type="time"
                value={formWorkEnd}
                onChange={(e) => setFormWorkEnd(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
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
                      isClosed ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300/40'
                    }`}
                  >
                    {d.short} {isClosed ? '✕' : ''}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/20">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>IBAN Hesap Sahibi</label>
              <input
                type="text"
                placeholder="Örn: Arda Türkmen"
                value={formIbanName}
                onChange={(e) => setFormIbanName(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>IBAN Numaranız</label>
              <input
                type="text"
                placeholder="TR..."
                value={formIban}
                onChange={(e) => setFormIban(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-xl border text-xs font-mono focus:outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Talep Edilen Kapora Tutarı (₺)</label>
              <input
                type="number"
                min="0"
                placeholder="Kapora (₺)"
                value={formDeposit}
                onChange={(e) => setFormDeposit(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          <button
            type="submit"
            className={`w-full text-white font-bold py-3 rounded-xl text-xs transition shadow-md ${theme.btn}`}
          >
            Ayarları Kaydet
          </button>
        </form>
      )}

      {/* ==================== MODALLAR ==================== */}

      {/* 1. RANDEVU DÜZENLEME MODALI */}
      {editAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditAppt} className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-base">Randevuyu Düzenle</h3>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Müşteri Adı</label>
              <input type="text" required value={editAppt.client_name} onChange={(e) => setEditAppt({ ...editAppt, client_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Telefon</label>
              <input type="tel" required value={editAppt.client_phone} onChange={(e) => setEditAppt({ ...editAppt, client_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">İşlem</label>
                <input type="text" required value={editAppt.service_name} onChange={(e) => setEditAppt({ ...editAppt, service_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Ücret (₺)</label>
                <input type="number" required value={editAppt.price} onChange={(e) => setEditAppt({ ...editAppt, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Tarih</label>
                <input type="date" required value={editAppt.appt_date} onChange={(e) => setEditAppt({ ...editAppt, appt_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Saat</label>
                <input type="time" required value={editAppt.appt_time} onChange={(e) => setEditAppt({ ...editAppt, appt_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Not</label>
              <input type="text" placeholder="Not" value={editAppt.notes || ''} onChange={(e) => setEditAppt({ ...editAppt, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Değişiklikleri Kaydet</button>
              <button type="button" onClick={() => setEditAppt(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button>
            </div>
          </form>
        </div>
      )}

      {/* 2. HİZMET DÜZENLEME MODALI */}
      {editSvc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditSvc} className="max-w-sm w-full bg-white text-slate-900 rounded-3xl p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-base">Hizmeti Düzenle</h3>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Hizmet Adı</label>
              <input type="text" required value={editSvc.name} onChange={(e) => setEditSvc({ ...editSvc, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Fiyat (₺)</label>
                <input type="number" required min="0" value={editSvc.price} onChange={(e) => setEditSvc({ ...editSvc, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Süre (dk)</label>
                <input type="number" required min="5" value={editSvc.duration_min} onChange={(e) => setEditSvc({ ...editSvc, duration_min: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-xs ${theme.btn}`}>Kaydet</button>
              <button type="button" onClick={() => setEditSvc(null)} className="px-4 bg-slate-100 rounded-xl text-xs font-bold">Vazgeç</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}