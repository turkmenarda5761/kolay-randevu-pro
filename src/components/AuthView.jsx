import { useState, useEffect } from 'react'
import { Scissors, Sparkles, Check, Star, Calendar, Store, Shield } from 'lucide-react'

export function BrandLogo({ size = 'md' }) {
  const box = size === 'lg' ? 'w-20 h-20 rounded-3xl' : 'w-10 h-10 rounded-xl'
  const icon = size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'
  return (
    <div className={`${box} bg-gradient-to-tr from-orange-500 via-violet-600 to-amber-400 p-[2px] shadow-xl relative shrink-0`}>
      <div className="w-full h-full bg-slate-950 rounded-[inherit] flex items-center justify-center text-white relative overflow-hidden">
        <Scissors className={`${icon} -rotate-12 text-amber-400 relative z-10`} />
        <span className="absolute bottom-1 right-1.5 text-[9px] font-black tracking-widest text-indigo-300">PRO</span>
      </div>
    </div>
  )
}

export function SplashScreen({ appVersion }) {
  const [step, setStep] = useState(0)
  const [pct, setPct] = useState(12)
  const steps = [
    'Salonlar hazırlanıyor...',
    'Canlı saatler senkronize ediliyor...',
    'Pazaryeri açılıyor...',
  ]

  useEffect(() => {
    const s = setInterval(() => setStep((p) => (p < 2 ? p + 1 : 2)), 750)
    const p = setInterval(() => setPct((v) => (v < 98 ? v + 6 : 100)), 110)
    return () => { clearInterval(s); clearInterval(p) }
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white select-none relative overflow-hidden">
      <style>{`
        @keyframes krSpin { to { transform: rotate(360deg); } }
        @keyframes krShimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes krFloat { 0%, 100% { transform: translateY(0px) scale(1); opacity: 0.4; } 50% { transform: translateY(-28px) scale(1.25); opacity: 0.9; } }
        @keyframes krPop { 0% { transform: scale(0.75); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        .kr-shimmer {
          background: linear-gradient(110deg, #fff 20%, #fdba74 45%, #fde68a 50%, #c4b5fd 55%, #fff 80%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: krShimmer 2.4s linear infinite;
        }
        .kr-ring { animation: krSpin 2.2s linear infinite; }
        .kr-pop { animation: krPop 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Arka plan aura ışıkları */}
      <div className="absolute w-[620px] h-[620px] bg-orange-500/20 rounded-full blur-[120px] animate-pulse -top-44 -left-44" />
      <div className="absolute w-[620px] h-[620px] bg-indigo-600/25 rounded-full blur-[120px] animate-pulse -bottom-44 -right-44" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:28px_28px] opacity-40" />

      {/* Yükselen parıltı parçacıkları */}
      {[
        { l: '18%', t: '72%', d: '3.2s', s: 'w-2 h-2 bg-amber-300' },
        { l: '82%', t: '66%', d: '2.8s', s: 'w-1.5 h-1.5 bg-orange-400' },
        { l: '30%', t: '24%', d: '3.6s', s: 'w-1.5 h-1.5 bg-indigo-300' },
        { l: '74%', t: '28%', d: '2.9s', s: 'w-2 h-2 bg-violet-300' },
        { l: '52%', t: '80%', d: '3.4s', s: 'w-1.5 h-1.5 bg-amber-200' },
      ].map((dot, idx) => (
        <span
          key={idx}
          style={{ left: dot.l, top: dot.t, animation: `krFloat ${dot.d} ease-in-out infinite`, animationDelay: `${idx * 0.3}s` }}
          className={`absolute rounded-full blur-[0.5px] ${dot.s}`}
        />
      ))}

      {/* Merkez Logo & Dönen Neon Halka */}
      <div className="relative z-10 flex flex-col items-center space-y-6 kr-pop">
        <div className="relative flex items-center justify-center w-32 h-32">
          <div
            className="absolute inset-0 rounded-[36px] kr-ring opacity-90"
            style={{ background: 'conic-gradient(from 0deg, #f97316, #6366f1, #fbbf24, transparent 70%)' }}
          />
          <div className="absolute inset-[3px] rounded-[33px] bg-slate-950" />
          <div className="relative z-10">
            <BrandLogo size="lg" />
          </div>
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight kr-shimmer">
            KolayRandevu Pro
          </h1>
          <p className="text-[11px] font-bold tracking-[0.3em] text-amber-300/90 uppercase flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Randevu & Güzellik Pazaryeri
          </p>
        </div>

        {/* Akıcı yükleme çubuğu & canlı durum */}
        <div className="w-64 space-y-2.5 pt-2">
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              style={{ width: `${pct}%` }}
              className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-indigo-400 rounded-full transition-all duration-150"
            />
          </div>
          <div className="flex justify-between items-center text-[11px] font-semibold text-slate-400">
            <span>{steps[step]}</span>
            <span className="text-amber-300 font-bold">%{Math.min(pct, 100)}</span>
          </div>
        </div>

        <span className="text-[10px] font-semibold text-slate-500 tracking-widest uppercase">
          v{appVersion || APP_VERSION} • Premium Edition
        </span>
      </div>
    </div>
  )
}

export default function AuthView({
  theme,
  authTab,
  setAuthTab,
  isRegister,
  setIsRegister,
  email,
  setEmail,
  password,
  setPassword,
  regPhone,
  setRegPhone,
  regBusinessName,
  setRegBusinessName,
  authMsg,
  setAuthMsg,
  authSubmitting,
  onSubmit,
  onGoogleLogin,
  showGoogle,
  updateBanner,
}) {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row relative overflow-hidden">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 text-white relative bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 overflow-hidden">
        <div className="absolute w-96 h-96 bg-orange-500/20 rounded-full blur-3xl -top-24 -left-24" />
        <div className="absolute w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl -bottom-24 -right-24" />

        <div className="relative z-10 flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <h2 className="text-lg font-black">KolayRandevu Pro</h2>
            <p className="text-xs text-slate-400">v{APP_VERSION} Pazaryeri</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-amber-300">
            <Star className="w-3.5 h-3.5 fill-amber-300" /> Türkiye'nin Modern Randevu Deneyimi
          </span>
          <h1 className="text-4xl font-black leading-tight">
            Beklemeden Randevu Al,{' '}
            <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
              İşletmeni Büyüt.
            </span>
          </h1>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-orange-400">
                <Store className="w-4 h-4" />
              </div>
              <span>Çoklu hizmet sepetiyle tek tıkla randevu oluştur</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-emerald-400">
                <Calendar className="w-4 h-4" />
              </div>
              <span>Canlı dolu/boş saat radarı ve çalışma günü kontrolü</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-amber-400">
                <Shield className="w-4 h-4" />
              </div>
              <span>IBAN kapora koruması, QR kod ve WhatsApp fiş sistemi</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-emerald-400" /> 7/24 Aktif</span>
          <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-emerald-400" /> Mobil & Masaüstü</span>
          <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-emerald-400" /> Güvenli Altyapı</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 lg:bg-none lg:bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-7 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5 flex flex-col items-center lg:hidden">
            <BrandLogo size="lg" />
            <h1 className="text-2xl font-black text-slate-900 pt-1">KolayRandevu Pro</h1>
          </div>

          <div className="hidden lg:block text-center">
            <h2 className="text-2xl font-black text-slate-900">
              {isRegister ? 'Hesap Oluştur' : 'Hoş Geldiniz'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {authTab === 'customer'
                ? 'En iyi salonları keşfedin ve hemen randevu alın.'
                : 'İşletme panelinize girip randevularınızı yönetin.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => { setAuthTab('customer'); setAuthMsg({ type: '', text: '' }) }}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${authTab === 'customer' ? `bg-white ${theme.accent} shadow-sm` : 'text-slate-500'}`}
            >
              👤 Müşteri Hesabı
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab('business'); setAuthMsg({ type: '', text: '' }) }}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${authTab === 'business' ? `bg-white ${theme.accent} shadow-sm` : 'text-slate-500'}`}
            >
              ✂️ İşletme / Kuaför
            </button>
          </div>

          {showGoogle && (
            <>
              <button
                type="button"
                onClick={onGoogleLogin}
                className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl border border-slate-300 text-xs shadow-sm transition"
              >
                <span className={`font-black text-sm ${theme.accent}`}>G</span>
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
            <div className={`p-3 rounded-xl text-xs font-medium ${authMsg.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              {authMsg.text}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-3">
            {isRegister && authTab === 'business' && (
              <input
                type="text"
                required
                placeholder="İşletme Adı (Örn: Türkmen Kuaför)"
                value={regBusinessName}
                onChange={(e) => setRegBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
            {isRegister && (
              <input
                type="tel"
                required
                placeholder="Cep Telefonu (05XX XXX XX XX)"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
            <input
              type="email"
              required
              placeholder="E-posta"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Şifre (en az 6 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={authSubmitting}
              className={`w-full text-white font-bold py-2.5 rounded-xl text-sm shadow-md transition ${theme.btn}`}
            >
              {authSubmitting ? 'İşleniyor...' : isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            {isRegister ? 'Hesabınız var mı?' : 'Hesabınız yok mu?'}{' '}
            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setAuthMsg({ type: '', text: '' }) }}
              className={`${theme.accent} font-bold hover:underline`}
            >
              {isRegister ? 'Giriş Yap' : 'Kayıt Ol'}
            </button>
          </p>
        </div>
      </div>
      {updateBanner}
    </div>
  )
}