import { useState } from 'react'
import {
  Store, Calendar, Search, Star, Heart, MapPin, ArrowLeft,
  Check, Copy, CreditCard, Clock, Sparkles, CheckCircle,
  MessageCircle, X, User, ShieldCheck, Flame, ChevronRight
} from 'lucide-react'
import { BrandLogo } from './AuthView'
import {
  CATEGORIES,
  formatDateTR,
  formatMoney,
  generateSlots,
  getTodayISO,
  formatPhoneForWA
} from '../utils'

export default function Marketplace({
  theme,
  darkMode,
  cardBg,
  inputBg,
  mutedText,
  marketBusinesses,
  marketSearch,
  setMarketSearch,
  marketCat,
  setMarketCat,
  marketSort,
  setMarketSort,
  favorites,
  toggleFavorite,
  getBizRating,
  openShopForCustomer,
  selectedBiz,
  setSelectedBiz,
  pubServices,
  bookedSlots,
  pubDate,
  setPubDate,
  pubTime,
  setPubTime,
  pubName,
  setPubName,
  pubPhone,
  setPubPhone,
  pubNote,
  setPubNote,
  pubSuccess,
  setPubSuccess,
  handlePublicBooking,
  myAppointments,
  handleCancelCustomerAppointment,
  setReviewAppt,
  allReviews,
  userEmail,
}) {
  const [custTab, setCustTab] = useState('explore') // 'explore' | 'my_appts' | 'profile'
  const [shopTab, setShopTab] = useState('services')
  const [cart, setCart] = useState([])
  const [copiedIban, setCopiedIban] = useState(false)

  function toggleCartItem(service) {
    setCart((prev) => {
      const exists = prev.find((s) => s.id === service.id)
      if (exists) return prev.filter((s) => s.id !== service.id)
      return [...prev, service]
    })
  }

  const cartTotal = cart.reduce((sum, s) => sum + Number(s.price || 0), 0)
  const cartDuration = cart.reduce((sum, s) => sum + Number(s.duration_min || 30), 0)

  const filteredList = marketBusinesses.filter((b) => {
    if (marketCat === '❤️ Favoriler' && !favorites.includes(b.id)) return false
    if (marketCat !== 'Tümü' && marketCat !== '❤️ Favoriler' && (b.category || 'Kuaför & Berber') !== marketCat) return false
    const q = marketSearch.toLowerCase().trim()
    return !q || b.business_name.toLowerCase().includes(q) || (b.city || '').toLowerCase().includes(q)
  })

  const sortedList = [...filteredList].sort((a, b) => {
    if (marketSort === 'rating') {
      const rA = getBizRating(a.id)?.avg || 0
      const rB = getBizRating(b.id)?.avg || 0
      return rB - rA
    }
    return new Date(b.created_at || 0) - new Date(a.created_at || 0)
  })

  const totalSpent = myAppointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + Number(a.price || 0), 0)
  const completedCount = myAppointments.filter((a) => a.status === 'completed').length

  return (
    <div className="space-y-6">
      {/* 2026 YÜZEN SEGMENT KONTROL (APPLE TARZI) */}
      <div className="flex justify-center">
        <div className="glass-panel p-1.5 rounded-2xl flex gap-1 shadow-2xl">
          {[
            { id: 'explore', label: 'Salonları Keşfet', count: marketBusinesses.length, icon: Store },
            { id: 'my_appts', label: 'Randevularım', count: myAppointments.length, icon: Calendar },
            { id: 'profile', label: 'Profilim', icon: User },
          ].map((tab) => {
            const Icon = tab.icon
            const active = custTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => { setCustTab(tab.id); setSelectedBiz(null) }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* 1. SEKME: SALONLARI KEŞFET */}
      {custTab === 'explore' && (
        selectedBiz ? (
          /* ==================== FÜTÜRİSTİK SALON DETAY SAYFASI ==================== */
          <div className="space-y-6">
            <button
              onClick={() => { setSelectedBiz(null); setCart([]) }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-card text-xs font-bold text-slate-300 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" /> Tüm Salonlara Dön
            </button>

            {/* Fütüristik Hero Başlığı */}
            <div className="glass-panel rounded-3xl overflow-hidden relative">
              <div className="h-40 bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-950 p-6 flex items-end justify-between relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.3),transparent_70%)]" />
                <button
                  onClick={() => toggleFavorite(selectedBiz.id)}
                  className="absolute top-4 right-4 p-2.5 rounded-2xl glass-panel hover:bg-white/20 transition z-10"
                >
                  <Heart className={`w-5 h-5 ${favorites.includes(selectedBiz.id) ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
                </button>
              </div>

              <div className="p-6 -mt-12 space-y-4 relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-end gap-4">
                    <BrandLogo size="lg" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-2xl font-black text-white">{selectedBiz.business_name}</h1>
                        <span className="text-[10px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-0.5 rounded-full uppercase tracking-wider">
                          {selectedBiz.category || 'Kuaför & Berber'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                        {selectedBiz.city && (
                          <span className="flex items-center gap-1 text-slate-300"><MapPin className="w-3.5 h-3.5 text-rose-400" /> {selectedBiz.city}</span>
                        )}
                        {getBizRating(selectedBiz.id) && (
                          <span className="flex items-center gap-1 font-bold text-amber-300 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full">
                            <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                            {getBizRating(selectedBiz.id).avg} ({getBizRating(selectedBiz.id).count} yorum)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {selectedBiz.phone && (
                    <a
                      href={`https://wa.me/${formatPhoneForWA(selectedBiz.phone)}?text=${encodeURIComponent(`Merhaba ${selectedBiz.business_name}, randevu hakkında bilgi almak istiyorum.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold hover:bg-emerald-500/30 transition shrink-0"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" /> WhatsApp'tan Sor
                    </a>
                  )}
                </div>

                {selectedBiz.description && (
                  <p className="text-xs text-slate-300/80 leading-relaxed max-w-2xl">{selectedBiz.description}</p>
                )}

                {/* Sekmeler */}
                <div className="flex gap-2 border-t border-white/10 pt-4 text-xs font-bold">
                  {[
                    { id: 'services', label: `Hizmet Menüsü (${pubServices.length})` },
                    { id: 'reviews', label: `Müşteri Yorumları (${getBizRating(selectedBiz.id)?.count || 0})` },
                    { id: 'about', label: 'Çalışma Saatleri & Konum' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setShopTab(st.id)}
                      className={`px-3.5 py-2 rounded-xl transition ${
                        shopTab === st.id ? 'bg-white/10 text-white border border-white/20' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* SEÇİLEN SEKME İÇERİĞİ */}
            {shopTab === 'services' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Sol: Çoklu Hizmet Kartları */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Hizmet Seçimi ({cart.length} Seçildi)
                    </h3>
                    <span className="text-[11px] text-indigo-400 font-semibold">İstediklerinize '+' basıp ekleyin</span>
                  </div>

                  {pubServices.length === 0 ? (
                    <div className="glass-panel p-8 rounded-3xl text-center text-xs text-slate-400">
                      Bu salon henüz hizmet eklememiş.
                    </div>
                  ) : (
                    pubServices.map((svc) => {
                      const inCart = cart.some((s) => s.id === svc.id)
                      return (
                        <div
                          key={svc.id}
                          onClick={() => toggleCartItem(svc)}
                          className={`p-4 rounded-2xl glass-card cursor-pointer flex items-center justify-between gap-4 ${
                            inCart
                              ? 'border-indigo-500/80 bg-indigo-600/20 shadow-lg shadow-indigo-500/20'
                              : 'hover:border-white/20'
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-white">{svc.name}</p>
                            <p className="text-xs text-slate-400 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-indigo-400" /> Yaklaşık {svc.duration_min} dakika
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-base font-black text-amber-300">
                              {formatMoney(svc.price)}
                            </span>
                            <button
                              type="button"
                              className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center text-xs transition ${
                                inCart
                                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                                  : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 hover:scale-105'
                              }`}
                            >
                              {inCart ? <X className="w-4 h-4" /> : '+'}
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Sağ: Fütüristik Tarih & Saat & Onay Paneli */}
                <div className="lg:col-span-5 glass-panel p-6 rounded-3xl space-y-4 sticky top-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" /> Randevu Sepeti
                    </h3>
                    <span className="text-xs font-bold text-amber-300">{formatMoney(cartTotal)}</span>
                  </div>

                  {pubSuccess ? (
                    <div className="p-6 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center space-y-3">
                      <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
                      <h4 className="font-bold text-white text-base">Randevunuz Alındı!</h4>
                      <p className="text-xs text-slate-300">Durumu "Randevularım" sekmesinden takip edebilirsiniz.</p>
                      <button
                        onClick={() => { setPubSuccess(false); setCart([]); setPubTime('') }}
                        className="text-xs font-bold text-emerald-400 underline"
                      >
                        Yeni Randevu Al
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        if (cart.length === 0) {
                          alert('Lütfen en az 1 hizmet seçin!')
                          return
                        }
                        const mergedService = {
                          name: cart.map((s) => s.name).join(' + '),
                          price: cartTotal,
                          duration_min: cartDuration,
                        }
                        handlePublicBooking(e, mergedService)
                      }}
                      className="space-y-4 text-xs"
                    >
                      {cart.length > 0 && (
                        <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-1">
                          <div className="flex justify-between font-bold text-slate-200">
                            <span>Seçilenler ({cart.length} Hizmet)</span>
                            <span className="text-amber-300">{formatMoney(cartTotal)}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {cart.map((s) => s.name).join(' • ')} (~{cartDuration} dk)
                          </p>
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tarih</label>
                        <input
                          type="date"
                          required
                          min={getTodayISO()}
                          value={pubDate}
                          onChange={(e) => { setPubDate(e.target.value); setPubTime('') }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-semibold focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Canlı Müsait Saatler</label>
                          <span className="text-[10px] text-slate-400">🟢 Boş | 🔴 Dolu</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-black/30 rounded-2xl border border-white/5">
                          {generateSlots(selectedBiz.work_start, selectedBiz.work_end).map((t) => {
                            const isBooked = bookedSlots.includes(t)
                            const isSelected = pubTime === t
                            return (
                              <button
                                key={t}
                                type="button"
                                disabled={isBooked}
                                onClick={() => setPubTime(t)}
                                className={`py-2 rounded-xl text-xs font-bold transition ${
                                  isBooked
                                    ? 'bg-rose-500/10 text-rose-400/40 line-through cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/40 scale-105'
                                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                                }`}
                              >
                                {t}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          required
                          placeholder="Adınız Soyadınız"
                          value={pubName}
                          onChange={(e) => setPubName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Telefon Numaranız (05XX...)"
                          value={pubPhone}
                          onChange={(e) => setPubPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                        />
                        <input
                          type="text"
                          placeholder="Özel Not / İstek (İsteğe bağlı)"
                          value={pubNote}
                          onChange={(e) => setPubNote(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      {/* Kapora Kutusu */}
                      {selectedBiz.iban && (
                        <div className="bg-amber-400/10 border border-amber-400/30 rounded-2xl p-3.5 space-y-2">
                          <p className="font-bold text-amber-300 flex items-center gap-1.5 text-xs">
                            <CreditCard className="w-4 h-4" /> Ön Ödeme (Kapora): {selectedBiz.deposit_price ?? 150} ₺
                          </p>
                          <p className="text-[11px] text-slate-300">Randevunuzun onaylanması için lütfen kaporayı gönderin:</p>
                          <div className="p-2.5 rounded-xl bg-black/40 border border-amber-400/20 flex justify-between items-center gap-2">
                            <div className="overflow-hidden">
                              <p className="text-[10px] uppercase font-bold text-slate-400">{selectedBiz.iban_name || selectedBiz.business_name}</p>
                              <p className="font-mono text-xs font-bold text-amber-200 truncate">{selectedBiz.iban}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedBiz.iban)
                                setCopiedIban(true)
                                setTimeout(() => setCopiedIban(false), 2000)
                              }}
                              className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg text-[10px] font-black shrink-0 transition"
                            >
                              {copiedIban ? 'Kopyalandı' : 'Kopyala'}
                            </button>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={cart.length === 0 || !pubTime}
                        className="w-full bg-gradient-to-r from-indigo-600 via-violet-600 to-amber-500 hover:opacity-90 text-white font-black py-3 rounded-2xl text-xs transition shadow-xl shadow-indigo-600/30 disabled:opacity-40"
                      >
                        {selectedBiz.iban
                          ? `Kaporayı Gönderdim (${formatMoney(cartTotal)}) • Randevuyu Al`
                          : `Randevuyu Onayla (${formatMoney(cartTotal)})`}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* Yorumlar Sekmesi */}
            {shopTab === 'reviews' && (
              <div className="glass-panel p-6 rounded-3xl space-y-4">
                <h3 className="font-bold text-sm text-white">Salon Yorumları</h3>
                {(!getBizRating(selectedBiz.id)?.list || getBizRating(selectedBiz.id).list.length === 0) ? (
                  <p className="text-xs text-slate-400 py-8 text-center">Henüz bu salona yorum yapılmamış.</p>
                ) : (
                  <div className="space-y-3">
                    {getBizRating(selectedBiz.id).list.map((r) => (
                      <div key={r.id} className="p-4 rounded-2xl glass-card space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-white">{r.customer_name}</span>
                          <span className="text-amber-300 font-bold">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                        </div>
                        {r.comment && <p className="text-xs text-slate-300">{r.comment}</p>}
                        <p className="text-[10px] text-slate-500">{formatDateTR(r.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bilgi Sekmesi */}
            {shopTab === 'about' && (
              <div className="glass-panel p-6 rounded-3xl space-y-4 text-xs">
                <h3 className="font-bold text-sm text-white">İşletme Bilgileri</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-white/5 space-y-1 border border-white/5">
                    <span className="text-[11px] text-slate-400 font-semibold">Çalışma Saatleri</span>
                    <p className="text-sm font-bold text-white">{selectedBiz.work_start || '09:00'} – {selectedBiz.work_end || '19:00'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 space-y-1 border border-white/5">
                    <span className="text-[11px] text-slate-400 font-semibold">Kapalı Günler</span>
                    <p className="text-sm font-bold text-white">
                      {Array.isArray(selectedBiz.closed_days) && selectedBiz.closed_days.length > 0
                        ? selectedBiz.closed_days.map((d) => (d === 0 ? 'Pazar' : d === 6 ? 'Cumartesi' : `${d}. Gün`)).join(', ')
                        : 'Haftanın her günü açık'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ==================== FÜTÜRİSTİK VİTRİN LİSTESİ ==================== */
          <div className="space-y-6">
            {/* INSTAGRAM / YEMEKSEPETİ TARZI HİKAYELER (STORIES) BANTI */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 px-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> Popüler Salonlar
              </span>
              <div className="flex gap-4 overflow-x-auto pb-2 px-1">
                {marketBusinesses.slice(0, 8).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => openShopForCustomer(b)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group"
                  >
                    <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-orange-500 via-violet-600 to-amber-400 group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-full bg-slate-950 p-1 flex items-center justify-center">
                        <BrandLogo size="md" />
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-slate-300 max-w-[70px] truncate group-hover:text-white">
                      {b.business_name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Arama & Filtreler (Glassmorphism) */}
            <div className="glass-panel p-4 rounded-3xl space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Kuaför, berber veya semt ara (Örn: Kadıköy)..."
                    value={marketSearch}
                    onChange={(e) => setMarketSearch(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <select
                  value={marketSort}
                  onChange={(e) => setMarketSort(e.target.value)}
                  className="px-3.5 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold text-white focus:outline-none"
                >
                  <option value="newest" className="bg-slate-900">En Yeniler</option>
                  <option value="rating" className="bg-slate-900">⭐ En Yüksek Puanlılar</option>
                </select>
              </div>

              {/* Kategori Hapları */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setMarketCat(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      marketCat === cat
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                        : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Salon Kartları Izgarası */}
            {sortedList.length === 0 ? (
              <div className="glass-panel p-12 rounded-3xl text-center text-xs text-slate-400">
                Aradığınız kriterlere uygun salon bulunamadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {sortedList.map((b) => {
                  const rating = getBizRating(b.id)
                  const isFav = favorites.includes(b.id)
                  return (
                    <div
                      key={b.id}
                      className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between group"
                    >
                      <div className="h-20 bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 p-4 flex items-start justify-between relative">
                        <span className="text-[10px] font-black bg-white/10 backdrop-blur-md text-indigo-300 border border-white/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          {b.category || 'Kuaför & Berber'}
                        </span>
                        <button
                          onClick={() => toggleFavorite(b.id)}
                          className="p-2 rounded-full glass-panel hover:bg-white/20 transition"
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                        </button>
                      </div>

                      <div className="p-5 -mt-8 space-y-4 flex-1 flex flex-col justify-between relative z-10">
                        <div className="space-y-2">
                          <BrandLogo size="md" />
                          <div>
                            <div className="flex justify-between items-center gap-2">
                              <h3 className="font-black text-base text-white truncate group-hover:text-indigo-300 transition-colors">
                                {b.business_name}
                              </h3>
                              {rating && (
                                <span className="text-xs font-bold text-amber-300 flex items-center gap-0.5 shrink-0 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" /> {rating.avg}
                                </span>
                              )}
                            </div>
                            {b.city && (
                              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-rose-400" /> {b.city}
                              </p>
                            )}
                          </div>
                          {b.description && (
                            <p className="text-xs text-slate-400 line-clamp-2">{b.description}</p>
                          )}
                        </div>

                        <div className="space-y-3 pt-3 border-t border-white/5">
                          <div className="flex justify-between text-xs items-center">
                            <span className="text-slate-400">Ön Ödeme:</span>
                            <span className="font-bold text-amber-300">
                              {b.iban ? `${b.deposit_price ?? 150} ₺` : 'Ön Ödemesiz'}
                            </span>
                          </div>
                          <button
                            onClick={() => openShopForCustomer(b)}
                            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-2.5 rounded-2xl text-xs transition shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1"
                          >
                            <span>Menüyü Gör & Randevu Al</span>
                            <ChevronRight className="w-3.5 h-3.5" />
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

      {/* 2. SEKME: ALDIĞIM RANDEVULAR */}
      {custTab === 'my_appts' && (
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <h2 className="text-base font-black text-white">Randevu Geçmişim ({myAppointments.length})</h2>
          {myAppointments.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">Henüz hiç randevu almadınız.</p>
          ) : (
            <div className="space-y-3">
              {myAppointments.map((a) => {
                const shop = marketBusinesses.find((b) => b.id === a.user_id)
                const isDone = a.status === 'completed'
                const isCancelled = a.status === 'cancelled'
                const alreadyReviewed = allReviews.some((r) => r.appointment_id === a.id)
                return (
                  <div key={a.id} className="p-4 rounded-2xl glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{shop?.business_name || 'İşletme'}</span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : isCancelled
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {isDone ? 'Onaylandı' : isCancelled ? 'İptal Edildi' : 'Onay Bekliyor'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        📅 {formatDateTR(a.appt_date)} • ⏰ {a.appt_time} • ✂️ {a.service_name} • <span className="font-bold text-amber-300">{formatMoney(a.price)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {a.status === 'pending' && (
                        <button
                          onClick={() => handleCancelCustomerAppointment(a.id)}
                          className="px-3 py-1.5 rounded-xl border border-rose-400/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition"
                        >
                          İptal Et
                        </button>
                      )}
                      {isDone && !alreadyReviewed && (
                        <button
                          onClick={() => setReviewAppt(a)}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-md shadow-amber-400/20"
                        >
                          <Star className="w-3.5 h-3.5 fill-slate-950" /> Puan Ver
                        </button>
                      )}
                      {alreadyReviewed && (
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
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

      {/* 3. SEKME: MÜŞTERİ PROFİLİ */}
      {custTab === 'profile' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl space-y-6 max-w-xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
              {userEmail?.[0]?.toUpperCase() || 'M'}
            </div>
            <div>
              <h2 className="text-lg font-black text-white">{pubName || 'Değerli Müşterimiz'}</h2>
              <p className="text-xs text-slate-400">{userEmail}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl glass-card space-y-1">
              <span className="text-slate-400 font-semibold">Tamamlanan Randevu</span>
              <p className="text-2xl font-black text-indigo-400">{completedCount}</p>
            </div>
            <div className="p-4 rounded-2xl glass-card space-y-1">
              <span className="text-slate-400 font-semibold">Toplam Harcama</span>
              <p className="text-2xl font-black text-amber-300">{formatMoney(totalSpent)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}