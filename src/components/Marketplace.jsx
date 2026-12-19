import { useState } from 'react'
import {
  Store, Calendar, Search, Star, Heart, MapPin, ArrowLeft,
  Check, Copy, CreditCard, Clock, Sparkles, CheckCircle,
  MessageCircle, ShoppingBag, X, User, Phone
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
  const [shopTab, setShopTab] = useState('services') // 'services' | 'reviews' | 'about'
  const [cart, setCart] = useState([]) // Çoklu hizmet sepeti
  const [copiedIban, setCopiedIban] = useState(false)

  // Sepete hizmet ekleme / çıkarma (Yemeksepeti sepet mantığı)
  function toggleCartItem(service) {
    setCart((prev) => {
      const exists = prev.find((s) => s.id === service.id)
      if (exists) return prev.filter((s) => s.id !== service.id)
      return [...prev, service]
    })
  }

  const cartTotal = cart.reduce((sum, s) => sum + Number(s.price || 0), 0)
  const cartDuration = cart.reduce((sum, s) => sum + Number(s.duration_min || 30), 0)

  // Filtrelenmiş salon listesi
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

  // Müşteri İstatistikleri (Profil Sekmesi)
  const totalSpent = myAppointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + Number(a.price || 0), 0)
  const completedCount = myAppointments.filter((a) => a.status === 'completed').length

  return (
    <div className="space-y-6">
      {/* ÜST GEZİNME SEKMELERİ */}
      <div className="flex items-center gap-2 border-b border-slate-200/20 pb-1">
        <button
          onClick={() => { setCustTab('explore'); setSelectedBiz(null) }}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition ${
            custTab === 'explore' ? `border-indigo-500 ${theme.accent}` : `border-transparent ${mutedText}`
          }`}
        >
          <Store className="w-4 h-4" /> Salonları Keşfet ({marketBusinesses.length})
        </button>
        <button
          onClick={() => { setCustTab('my_appts'); setSelectedBiz(null) }}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition ${
            custTab === 'my_appts' ? `border-indigo-500 ${theme.accent}` : `border-transparent ${mutedText}`
          }`}
        >
          <Calendar className="w-4 h-4" /> Randevularım ({myAppointments.length})
        </button>
        <button
          onClick={() => { setCustTab('profile'); setSelectedBiz(null) }}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition ${
            custTab === 'profile' ? `border-indigo-500 ${theme.accent}` : `border-transparent ${mutedText}`
          }`}
        >
          <User className="w-4 h-4" /> Hesabım
        </button>
      </div>

      {/* 1. SEKME: SALONLARI KEŞFET */}
      {custTab === 'explore' && (
        selectedBiz ? (
          /* ==================== YEMEKSEPETİ SALON DETAY SAYFASI ==================== */
          <div className="space-y-6">
            <button
              onClick={() => { setSelectedBiz(null); setCart([]) }}
              className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-indigo-600 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Tüm Salonlara Dön
            </button>

            {/* Kapak & Profil Başlığı */}
            <div className={`rounded-3xl border overflow-hidden shadow-sm ${cardBg}`}>
              <div className={`h-32 bg-gradient-to-r ${theme.grad} p-6 flex items-end justify-between text-white relative`}>
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <button
                    onClick={() => toggleFavorite(selectedBiz.id)}
                    className="p-2 rounded-full bg-white/90 hover:bg-white shadow-md transition"
                  >
                    <Heart className={`w-4 h-4 ${favorites.includes(selectedBiz.id) ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
                  </button>
                </div>
              </div>

              <div className="p-6 -mt-12 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-end gap-4">
                    <BrandLogo size="lg" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-2xl font-black">{selectedBiz.business_name}</h1>
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
                          {selectedBiz.category || 'Kuaför & Berber'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                        {selectedBiz.city && (
                          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {selectedBiz.city}</span>
                        )}
                        {getBizRating(selectedBiz.id) && (
                          <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {getBizRating(selectedBiz.id).avg} ({getBizRating(selectedBiz.id).count} yorum)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {selectedBiz.phone && (
                    <a
                      href={`https://wa.me/${formatPhoneForWA(selectedBiz.phone)}?text=${encodeURIComponent(`Merhaba ${selectedBiz.business_name}, randevu hakkında soru sormak istiyorum.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" /> WhatsApp'tan Sor
                    </a>
                  )}
                </div>

                {selectedBiz.description && (
                  <p className={`text-xs ${mutedText} leading-relaxed`}>{selectedBiz.description}</p>
                )}

                {/* Salon Sekmeleri */}
                <div className="flex gap-2 border-t border-slate-200/20 pt-3 text-xs font-bold">
                  {[
                    { id: 'services', label: `Hizmet Menüsü (${pubServices.length})` },
                    { id: 'reviews', label: `Müşteri Yorumları (${getBizRating(selectedBiz.id)?.count || 0})` },
                    { id: 'about', label: 'Çalışma Saatleri & Konum' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setShopTab(st.id)}
                      className={`px-3 py-1.5 rounded-xl transition ${
                        shopTab === st.id ? `${theme.btn} text-white` : 'hover:bg-slate-500/10'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* SEÇİLEN SALON SEKMESİ İÇERİĞİ */}
            {shopTab === 'services' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Sol: Hizmet Menüsü (Yemeksepeti Restoran Menüsü Gibi) */}
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Scissors className="w-4 h-4" /> Hizmet Seçin (Birden Fazla Seçebilirsiniz)
                  </h3>

                  {pubServices.length === 0 ? (
                    <div className={`p-8 rounded-3xl border text-center text-xs ${cardBg} ${mutedText}`}>
                      Bu salon henüz hizmet listesi eklememiş.
                    </div>
                  ) : (
                    pubServices.map((svc) => {
                      const inCart = cart.some((s) => s.id === svc.id)
                      return (
                        <div
                          key={svc.id}
                          onClick={() => toggleCartItem(svc)}
                          className={`p-4 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-4 ${
                            inCart
                              ? 'border-indigo-600 bg-indigo-50/70 font-semibold shadow-sm'
                              : `${cardBg} hover:border-slate-300`
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-bold">{svc.name}</p>
                            <p className={`text-xs ${mutedText} flex items-center gap-1`}>
                              <Clock className="w-3.5 h-3.5" /> Yaklaşık {svc.duration_min} dakika
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`text-sm font-black ${theme.accent}`}>
                              {formatMoney(svc.price)}
                            </span>
                            <button
                              type="button"
                              className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center text-xs transition ${
                                inCart
                                  ? 'bg-rose-500 text-white'
                                  : `${theme.btn} text-white shadow-sm`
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

                {/* Sağ: Tarih & Canlı Saat Seçici + Onay Kutusu */}
                <div className={`lg:col-span-5 p-6 rounded-3xl border shadow-sm space-y-4 sticky top-4 ${cardBg}`}>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Tarih & Saat Seçimi
                  </h3>

                  {pubSuccess ? (
                    <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
                      <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
                      <h4 className="font-bold text-emerald-900">Randevunuz Alındı!</h4>
                      <p className="text-xs text-emerald-700">Durumu "Randevularım" sekmesinden takip edebilirsiniz.</p>
                      <button
                        onClick={() => { setPubSuccess(false); setCart([]); setPubTime('') }}
                        className="text-xs font-bold text-emerald-800 underline"
                      >
                        Yeni Randevu Al
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        // Çoklu hizmet adını ve toplam fiyatını tek kayıtta birleştir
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
                      className="space-y-4"
                    >
                      {/* Sepet Özeti */}
                      {cart.length > 0 && (
                        <div className="p-3.5 bg-slate-100/70 rounded-2xl space-y-1.5 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>Seçilen Hizmetler ({cart.length})</span>
                            <span className={theme.accent}>{formatMoney(cartTotal)}</span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {cart.map((s) => s.name).join(', ')} • ~{cartDuration} dk
                          </p>
                        </div>
                      )}

                      <div>
                        <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Tarih</label>
                        <input
                          type="date"
                          required
                          min={getTodayISO()}
                          value={pubDate}
                          onChange={(e) => { setPubDate(e.target.value); setPubTime('') }}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none ${inputBg}`}
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className={`block text-xs font-semibold ${mutedText}`}>Saat</label>
                          <span className="text-[10px] text-slate-400">🟢 Boş | 🔴 Dolu</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-500/10 rounded-2xl">
                          {generateSlots(selectedBiz.work_start, selectedBiz.work_end).map((t) => {
                            const isBooked = bookedSlots.includes(t)
                            const isSelected = pubTime === t
                            return (
                              <button
                                key={t}
                                type="button"
                                disabled={isBooked}
                                onClick={() => setPubTime(t)}
                                className={`py-1.5 rounded-xl text-xs font-bold transition ${
                                  isBooked
                                    ? 'bg-rose-500/15 text-rose-400 line-through cursor-not-allowed'
                                    : isSelected
                                    ? `${theme.btn} text-white shadow-md`
                                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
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
                          className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Telefonunuz (05XX...)"
                          value={pubPhone}
                          onChange={(e) => setPubPhone(e.target.value)}
                          className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                        />
                        <input
                          type="text"
                          placeholder="Özel istek / Not (İsteğe bağlı)"
                          value={pubNote}
                          onChange={(e) => setPubNote(e.target.value)}
                          className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                        />
                      </div>

                      {/* Kapora Kutusu */}
                      {selectedBiz.iban && (
                        <div className="bg-amber-500/10 border border-amber-300/40 rounded-2xl p-3.5 space-y-1.5 text-xs">
                          <p className="font-bold text-amber-600 flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4" /> Ön Ödeme (Kapora): {selectedBiz.deposit_price ?? 150} ₺
                          </p>
                          <p className="text-[11px] opacity-80">Randevunuzun onaylanması için lütfen kaporayı gönderin:</p>
                          <div className="p-2 rounded-xl border border-amber-300/30 bg-white/70 flex justify-between items-center gap-2">
                            <div className="overflow-hidden">
                              <p className="text-[10px] uppercase font-bold text-slate-400">{selectedBiz.iban_name || selectedBiz.business_name}</p>
                              <p className="font-mono text-xs font-bold truncate text-slate-800">{selectedBiz.iban}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedBiz.iban)
                                setCopiedIban(true)
                                setTimeout(() => setCopiedIban(false), 2000)
                              }}
                              className="px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg text-[10px] font-bold shrink-0"
                            >
                              {copiedIban ? 'Kopyalandı' : 'Kopyala'}
                            </button>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={cart.length === 0 || !pubTime}
                        className={`w-full text-white font-bold py-3 rounded-2xl text-xs transition shadow-md disabled:opacity-40 ${theme.btn}`}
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

            {/* YORUMLAR SEKMESİ */}
            {shopTab === 'reviews' && (
              <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
                <h3 className="font-bold text-sm">Salon Yorumları</h3>
                {(!getBizRating(selectedBiz.id)?.list || getBizRating(selectedBiz.id).list.length === 0) ? (
                  <p className={`text-xs ${mutedText} py-8 text-center`}>Henüz bu salona yorum yapılmamış.</p>
                ) : (
                  <div className="space-y-3">
                    {getBizRating(selectedBiz.id).list.map((r) => (
                      <div key={r.id} className="p-3.5 rounded-2xl border border-slate-200/40 space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold">{r.customer_name}</span>
                          <span className="text-amber-500 font-bold">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                        </div>
                        {r.comment && <p className="text-xs opacity-80">{r.comment}</p>}
                        <p className={`text-[10px] ${mutedText}`}>{formatDateTR(r.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BİLGİ & ÇALIŞMA SAATLERİ SEKMESİ */}
            {shopTab === 'about' && (
              <div className={`p-6 rounded-3xl border space-y-4 ${cardBg} text-xs`}>
                <h3 className="font-bold text-sm">İşletme Bilgileri</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-500/10 space-y-1">
                    <span className={`text-[11px] font-semibold ${mutedText}`}>Çalışma Saatleri</span>
                    <p className="text-sm font-bold">{selectedBiz.work_start || '09:00'} – {selectedBiz.work_end || '19:00'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-500/10 space-y-1">
                    <span className={`text-[11px] font-semibold ${mutedText}`}>Kapalı Günler</span>
                    <p className="text-sm font-bold">
                      {Array.isArray(selectedBiz.closed_days) && selectedBiz.closed_days.length > 0
                        ? selectedBiz.closed_days.map((d) => (d === 0 ? 'Pazar' : d === 6 ? 'Cumartesi' : `${d}. Gün`)).join(', ')
                        : 'Haftanın her günü açık'}
                    </p>
                  </div>
                </div>
                {selectedBiz.city && (
                  <div className="pt-2">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedBiz.business_name + ' ' + selectedBiz.city)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-indigo-600 font-bold underline"
                    >
                      <MapPin className="w-4 h-4 text-rose-500" /> Google Haritalar'da Aç
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ==================== YEMEKSEPETİ SALON VİTRİN LİSTESİ ==================== */
          <div className="space-y-6">
            {/* Banner */}
            <div className={`bg-gradient-to-r ${theme.grad} rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row justify-between items-center gap-4`}>
              <div className="space-y-2 text-center sm:text-left">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 px-3 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" /> KolayRandevu Pazaryeri
                </span>
                <h2 className="text-2xl sm:text-3xl font-black">Şehrindeki En İyi Salonları Keşfet</h2>
                <p className="text-xs text-white/80 max-w-md">
                  Boş saatleri canlı gör, hizmetleri sepete ekle, beklemeden randevunu al.
                </p>
              </div>
            </div>

            {/* Arama & Filtreler */}
            <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Kuaför, berber veya şehir ara (Kadıköy, Sultanbeyli...)"
                    value={marketSearch}
                    onChange={(e) => setMarketSearch(e.target.value)}
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>
                <select
                  value={marketSort}
                  onChange={(e) => setMarketSort(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-bold focus:outline-none ${inputBg}`}
                >
                  <option value="newest">En Yeniler</option>
                  <option value="rating">⭐ En Yüksek Puanlılar</option>
                </select>
              </div>

              {/* Kategori Butonları */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setMarketCat(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      marketCat === cat
                        ? `${theme.btn} text-white shadow-sm`
                        : 'bg-slate-500/10 hover:bg-slate-500/20'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Salon Kartları Izgarası */}
            {sortedList.length === 0 ? (
              <div className={`p-12 rounded-3xl border border-dashed text-center text-xs ${cardBg} ${mutedText}`}>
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
                      className={`rounded-3xl border overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col justify-between ${cardBg}`}
                    >
                      <div className={`h-20 bg-gradient-to-r ${theme.grad} p-4 flex items-start justify-between text-white`}>
                        <span className="text-[10px] font-bold bg-white/95 text-slate-800 px-2.5 py-1 rounded-full shadow-sm">
                          {b.category || 'Kuaför & Berber'}
                        </span>
                        <button
                          onClick={() => toggleFavorite(b.id)}
                          className="p-1.5 rounded-full bg-white/90 hover:bg-white transition"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
                        </button>
                      </div>

                      <div className="p-5 -mt-8 space-y-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <BrandLogo size="md" />
                          <div>
                            <div className="flex justify-between items-center gap-2">
                              <h3 className="font-black text-base truncate">{b.business_name}</h3>
                              {rating && (
                                <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5 shrink-0">
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rating.avg}
                                </span>
                              )}
                            </div>
                            {b.city && (
                              <p className={`text-xs flex items-center gap-1 mt-0.5 ${mutedText}`}>
                                <MapPin className="w-3.5 h-3.5 text-rose-500" /> {b.city}
                              </p>
                            )}
                          </div>
                          {b.description && (
                            <p className={`text-xs line-clamp-2 ${mutedText}`}>{b.description}</p>
                          )}
                        </div>

                        <div className="space-y-3 pt-2 border-t border-slate-200/20">
                          <div className="flex justify-between text-xs items-center">
                            <span className={mutedText}>Ön Ödeme:</span>
                            <span className="font-bold text-amber-600">
                              {b.iban ? `${b.deposit_price ?? 150} ₺` : 'Ön Ödemesiz'}
                            </span>
                          </div>
                          <button
                            onClick={() => openShopForCustomer(b)}
                            className={`w-full text-white font-bold py-2.5 rounded-xl text-xs transition shadow-sm ${theme.btn}`}
                          >
                            Menüyü Gör & Randevu Al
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
        <div className={`p-6 rounded-3xl border space-y-4 ${cardBg}`}>
          <h2 className="text-base font-bold">Randevu Geçmişim ({myAppointments.length})</h2>
          {myAppointments.length === 0 ? (
            <p className={`text-xs ${mutedText} py-8 text-center`}>Henüz hiç randevu almadınız.</p>
          ) : (
            <div className="space-y-3">
              {myAppointments.map((a) => {
                const shop = marketBusinesses.find((b) => b.id === a.user_id)
                const isDone = a.status === 'completed'
                const isCancelled = a.status === 'cancelled'
                const alreadyReviewed = allReviews.some((r) => r.appointment_id === a.id)
                return (
                  <div key={a.id} className="p-4 rounded-2xl border border-slate-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{shop?.business_name || 'İşletme'}</span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : isCancelled
                            ? 'bg-rose-500/20 text-rose-500'
                            : 'bg-amber-500/20 text-amber-500'
                        }`}>
                          {isDone ? 'Onaylandı' : isCancelled ? 'İptal / Gelmedi' : 'Bekliyor'}
                        </span>
                      </div>
                      <p className={`text-xs ${mutedText}`}>
                        📅 {formatDateTR(a.appt_date)} • ⏰ {a.appt_time} • ✂️ {a.service_name} • <span className="font-bold text-emerald-500">{formatMoney(a.price)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {a.status === 'pending' && (
                        <button
                          onClick={() => handleCancelCustomerAppointment(a.id)}
                          className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-500 text-xs font-bold hover:bg-rose-500/10"
                        >
                          İptal Et
                        </button>
                      )}
                      {isDone && !alreadyReviewed && (
                        <button
                          onClick={() => setReviewAppt(a)}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-sm"
                        >
                          <Star className="w-3.5 h-3.5 fill-slate-950" /> Puan Ver
                        </button>
                      )}
                      {alreadyReviewed && (
                        <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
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

      {/* 3. SEKME: MÜŞTERİ PROFİLİ & İSTATİSTİKLERİ */}
      {custTab === 'profile' && (
        <div className={`p-6 rounded-3xl border space-y-6 max-w-xl ${cardBg}`}>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white font-black text-xl flex items-center justify-center">
              {userEmail?.[0]?.toUpperCase() || 'M'}
            </div>
            <div>
              <h2 className="text-lg font-black">{pubName || 'Müşteri'}</h2>
              <p className={`text-xs ${mutedText}`}>{userEmail}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-slate-500/10 space-y-1">
              <span className={mutedText}>Tamamlanan Randevu</span>
              <p className="text-2xl font-black text-indigo-500">{completedCount}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-500/10 space-y-1">
              <span className={mutedText}>Toplam Harcama</span>
              <p className="text-2xl font-black text-emerald-500">{formatMoney(totalSpent)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold">Favori Salonlarım ({favorites.length})</h4>
            {favorites.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>Henüz favori salon eklemediniz.</p>
            ) : (
              <div className="space-y-1.5">
                {favorites.map((fid) => {
                  const b = marketBusinesses.find((x) => x.id === fid)
                  if (!b) return null
                  return (
                    <div key={fid} className="p-3 rounded-xl border border-slate-200/40 flex justify-between items-center text-xs">
                      <span className="font-bold">{b.business_name} ({b.city || 'Şehir'})</span>
                      <button onClick={() => openShopForCustomer(b)} className={`text-xs font-bold ${theme.accent}`}>
                        Randevu Al &rarr;
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}