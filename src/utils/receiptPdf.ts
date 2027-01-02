import type { DebtReceipt } from '@/types/debt'
import logoUrl from '@/assets/images/piggie-logo.webp'

const peso = (n: number) => `PHP ${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })

/** Who paid whom, or who cancelled debts with whom, in one line. */
export function receiptParties(r: DebtReceipt): string {
  const first = r.lines[0]
  if (!first) return ''
  if (r.kind === 'PAYMENT') return `${first.borrowerName ?? 'Someone'} paid ${first.lenderName ?? 'someone'}`
  return `${first.lenderName ?? 'Someone'} and ${first.borrowerName ?? 'someone'}`
}

/** The logo as a PNG data URL, since the PDF library cannot read webp. Null when it cannot be loaded. */
function loadLogo(): Promise<{ data: string; ratio: number } | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      canvas.getContext('2d')?.drawImage(img, 0, 0)
      resolve({ data: canvas.toDataURL('image/png'), ratio: img.naturalWidth / img.naturalHeight })
    }
    img.onerror = () => resolve(null)
    img.src = logoUrl
  })
}

const shortDay = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })

/** Draws the receipt as a PDF document. The PDF library loads only when a receipt is made. */
async function buildReceiptPdf(r: DebtReceipt) {
  const { jsPDF } = await import('jspdf')
  const logo = await loadLogo()
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const left = 20
  const right = 190
  let y = 24

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  let textX = left
  if (logo) {
    const h = 14
    doc.addImage(logo.data, 'PNG', left, y - 10, h * logo.ratio, h)
    textX = left + h * logo.ratio + 3
  }
  doc.text('Piggie', textX, y)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(110)
  doc.text(r.kind === 'PAYMENT' ? 'Payment receipt' : 'Offset receipt', right, y, { align: 'right' })
  doc.setTextColor(0)
  y += 6
  doc.setDrawColor(200)
  doc.line(left, y, right, y)
  y += 10

  const fact = (label: string, value: string) => {
    doc.setFontSize(10)
    doc.setTextColor(110)
    doc.text(label, left, y)
    doc.setTextColor(0)
    doc.text(value, right, y, { align: 'right' })
    y += 7
  }
  fact('Receipt no.', r.receiptNo)
  fact('Date', day(r.paidOn))
  fact('Tracker', r.trackerName)
  fact(r.kind === 'PAYMENT' ? 'Payment' : 'Between', receiptParties(r))
  fact('Settled by', r.recordedBy)
  if (r.reversed) {
    doc.setTextColor(200, 40, 40)
    doc.setFont('helvetica', 'bold')
    doc.text('REVERSED. Every payment on this receipt was voided.', left, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(0)
    y += 7
  }
  y += 4

  // Right edges of the money columns. The item name sits at the left, the date it was added after it.
  const addedX = 80
  const totalX = 122
  const paidX = 156
  const balanceX = right
  const head = () => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(0)
    doc.text('Item', left, y)
    doc.text('Added', addedX, y)
    doc.text('Total', totalX, y, { align: 'right' })
    doc.text('Paid', paidX, y, { align: 'right' })
    doc.text('Balance', balanceX, y, { align: 'right' })
    y += 2
    doc.line(left, y, right, y)
    y += 6
    doc.setFont('helvetica', 'normal')
  }
  head()
  for (const line of r.lines) {
    if (y > 255) {
      doc.addPage()
      y = 24
      head()
    }
    const tone = line.voided ? 150 : 0
    const balance = Math.max(line.entryAmount - line.entryPaid, 0)
    doc.setFontSize(9)
    doc.setTextColor(tone)
    doc.text(doc.splitTextToSize(line.title, 52)[0], left, y)
    doc.text(shortDay(line.entryDate), addedX, y)
    doc.text(peso(line.entryAmount), totalX, y, { align: 'right' })
    doc.text(peso(line.amount), paidX, y, { align: 'right' })
    doc.text(balance > 0 ? peso(balance) : 'Settled', balanceX, y, { align: 'right' })
    // Who lent to whom only matters on an offset, where debts run both ways. A payment already says who paid whom.
    const sub = [r.kind === 'OFFSET' ? `${line.lenderName ?? '?'} lent to ${line.borrowerName ?? '?'}` : '', line.voided ? '(voided)' : '']
      .filter(Boolean)
      .join(' ')
    if (sub) {
      doc.setFontSize(7)
      doc.setTextColor(120)
      doc.text(sub, left, y + 4)
    }
    y += 11
  }
  doc.setTextColor(0)
  doc.line(left, y - 4, right, y - 4)
  y += 3
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(r.kind === 'PAYMENT' ? 'Total paid' : 'Cancelled on each side', left, y)
  doc.text(peso(r.amount), right, y, { align: 'right' })
  y += 10

  if (r.note) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(110)
    doc.text('Note', left, y)
    doc.setTextColor(0)
    doc.text(doc.splitTextToSize(r.note, right - left - 20), left + 20, y)
    y += 10
  }

  doc.setFontSize(8)
  doc.setTextColor(140)
  doc.text(`Made by Piggie on ${day(new Date().toISOString())}.`, left, 285)

  return doc
}

/** Makes the receipt as a PDF and saves it. */
export async function downloadReceiptPdf(r: DebtReceipt) {
  const doc = await buildReceiptPdf(r)
  doc.save(`${r.receiptNo}.pdf`)
}

/** Makes the receipt as a PDF and shows it in a new browser tab, without saving it. */
export async function viewReceiptPdf(r: DebtReceipt) {
  // Open the tab first, while the click still counts, or the browser blocks it as a pop-up.
  const tab = window.open('', '_blank')
  try {
    const doc = await buildReceiptPdf(r)
    const url = URL.createObjectURL(doc.output('blob'))
    if (!tab) {
      window.location.assign(url)
      return
    }
    tab.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e) {
    tab?.close()
    throw e
  }
}
