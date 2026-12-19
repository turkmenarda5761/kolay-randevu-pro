export const APP_VERSION = '3.1.0'
export const ADMIN_WHATSAPP = '905546966057'

export const CATEGORIES = [
  'Tümü',
  '❤️ Favoriler',
  'Kuaför & Berber',
  'Güzellik Merkezi',
  'Klinik & Sağlık',
  'Oto Bakım',
]

export const DAY_LABELS = [
  { id: 1, short: 'Pzt' }, { id: 2, short: 'Sal' }, { id: 3, short: 'Çar' },
  { id: 4, short: 'Per' }, { id: 5, short: 'Cum' }, { id: 6, short: 'Cmt' }, { id: 0, short: 'Paz' },
]

export const THEMES = {
  indigo: { name: 'İndigo Pro', btn: 'bg-indigo-600 hover:bg-indigo-700', soft: 'bg-indigo-50 text-indigo-700 border-indigo-200', grad: 'from-indigo-600 via-violet-600 to-indigo-800', accent: 'text-indigo-600', bar: 'from-indigo-600 to-violet-500' },
  emerald: { name: 'Zümrüt Spa', btn: 'bg-emerald-600 hover:bg-emerald-700', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200', grad: 'from-emerald-600 via-teal-600 to-slate-900', accent: 'text-emerald-600', bar: 'from-emerald-600 to-teal-500' },
  rose: { name: 'Lüks Güzellik', btn: 'bg-rose-600 hover:bg-rose-700', soft: 'bg-rose-50 text-rose-700 border-rose-200', grad: 'from-rose-600 via-fuchsia-600 to-slate-900', accent: 'text-rose-600', bar: 'from-rose-600 to-fuchsia-500' },
}

export function toISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function getTodayISO() { return toISO(new Date()) }
export function getTomorrowISO() { const n = new Date(); n.setDate(n.getDate() + 1); return toISO(n) }

export function formatPhoneForWA(phone) {
  let d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '90' + d.slice(1)
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d
  return d
}
export function isValidTRPhone(phone) { return /^905\d{9}$/.test(formatPhoneForWA(phone)) }
export function formatDateTR(iso) { return iso ? String(iso).split('T')[0].split('-').reverse().join('.') : '' }
export function formatMoney(amount) { return Number(amount || 0).toLocaleString('tr-TR') + ' ₺' }

// SAAT HATASI KESİN ÇÖZÜM: Sadece sabah 09:00 - akşam 19:00 arası yarımşar saatlik TEKLİ liste
export function generateSlots(start = '09:00', end = '19:00') {
  const slots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00'
  ]
  return slots
}

export function isNewerVersion(latest, current) {
  if (!latest || !current) return false
  const a = String(latest).replace(/^v/, '').split('.').map(Number)
  const b = String(current).replace(/^v/, '').split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true
    if ((a[i] || 0) < (b[i] || 0)) return false
  }
  return false
}