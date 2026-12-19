export const APP_VERSION = '3.0.0'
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
  { id: 1, short: 'Pzt', full: 'Pazartesi' },
  { id: 2, short: 'Sal', full: 'Salı' },
  { id: 3, short: 'Çar', full: 'Çarşamba' },
  { id: 4, short: 'Per', full: 'Perşembe' },
  { id: 5, short: 'Cum', full: 'Cuma' },
  { id: 6, short: 'Cmt', full: 'Cumartesi' },
  { id: 0, short: 'Paz', full: 'Pazar' },
]

export const THEMES = {
  indigo: {
    name: 'Trendyol İndigo',
    btn: 'bg-indigo-600 hover:bg-indigo-700',
    soft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    grad: 'from-indigo-600 via-violet-600 to-indigo-800',
    accent: 'text-indigo-600',
    ring: 'ring-indigo-500',
    bar: 'from-indigo-600 to-violet-500',
  },
  orange: {
    name: 'Trendyol Turuncu',
    btn: 'bg-orange-500 hover:bg-orange-600',
    soft: 'bg-orange-50 text-orange-700 border-orange-200',
    grad: 'from-orange-500 via-amber-500 to-rose-600',
    accent: 'text-orange-600',
    ring: 'ring-orange-500',
    bar: 'from-orange-500 to-rose-500',
  },
  emerald: {
    name: 'Zümrüt Spa',
    btn: 'bg-emerald-600 hover:bg-emerald-700',
    soft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    grad: 'from-emerald-600 via-teal-600 to-slate-900',
    accent: 'text-emerald-600',
    ring: 'ring-emerald-500',
    bar: 'from-emerald-600 to-teal-500',
  },
  rose: {
    name: 'Lüks Güzellik',
    btn: 'bg-rose-600 hover:bg-rose-700',
    soft: 'bg-rose-50 text-rose-700 border-rose-200',
    grad: 'from-rose-600 via-pink-600 to-purple-800',
    accent: 'text-rose-600',
    ring: 'ring-rose-500',
    bar: 'from-rose-600 to-pink-500',
  },
}

export function toISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function getTodayISO() {
  return toISO(new Date())
}

export function getTomorrowISO() {
  const n = new Date()
  n.setDate(n.getDate() + 1)
  return toISO(n)
}

export function formatPhoneForWA(phone) {
  let d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '90' + d.slice(1)
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d
  return d
}

export function isValidTRPhone(phone) {
  return /^905\d{9}$/.test(formatPhoneForWA(phone))
}

export function formatDateTR(iso) {
  return iso ? String(iso).split('T')[0].split('-').reverse().join('.') : ''
}

export function formatMoney(amount) {
  return Number(amount || 0).toLocaleString('tr-TR') + ' ₺'
}

export function generateSlots(start = '09:00', end = '19:00') {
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

export function openWA(phone, msg) {
  window.open(`https://wa.me/${formatPhoneForWA(phone)}?text=${encodeURIComponent(msg)}`, '_blank')
}

export function exportAppointmentsCSV(appointments) {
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
  const csv = '\uFEFF' + [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
    .join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `kolayrandevu-rapor-${getTodayISO()}.csv`
  link.click()
  URL.revokeObjectURL(url)
}