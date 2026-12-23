import { jsPDF } from 'jspdf';

const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`; // default PDF fonts have no rupee glyph
const date = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export function downloadReceipt(fee, school) {
  const doc = new jsPDF({ unit: 'pt', format: 'a5' });
  const W = doc.internal.pageSize.getWidth();
  const m = 36;

  // Header band
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, W, 78, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(school?.schoolName || 'School', m, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const sub = [school?.address, school?.mobile].filter(Boolean).join('  |  ');
  if (sub) doc.text(sub.slice(0, 90), m, 54);
  doc.setFontSize(11);
  doc.text('FEE RECEIPT', W - m, 36, { align: 'right' });

  // Meta
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(`Receipt No: ${fee.receiptNo}`, m, 108);
  doc.text(`Date: ${date(fee.paymentDate)}`, W - m, 108, { align: 'right' });
  doc.setDrawColor(226, 232, 240);
  doc.line(m, 118, W - m, 118);

  // Student
  doc.setFont('helvetica', 'bold');
  doc.text('Student', m, 140);
  doc.setFont('helvetica', 'normal');
  doc.text(fee.studentName, m + 90, 140);
  doc.setFont('helvetica', 'bold');
  doc.text('Class', m, 160);
  doc.setFont('helvetica', 'normal');
  doc.text(String(fee.class), m + 90, 160);

  // Amounts table
  const rows = [
    ['Total fee', money(fee.feeAmount)],
    ['Amount paid', money(fee.paidAmount)],
    ['Balance due', money(fee.remainingAmount)],
  ];
  let y = 196;
  doc.setFillColor(241, 245, 249);
  doc.rect(m, y - 16, W - m * 2, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Description', m + 8, y);
  doc.text('Amount', W - m - 8, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  rows.forEach(([k, v]) => {
    y += 26;
    doc.text(k, m + 8, y);
    doc.text(v, W - m - 8, y, { align: 'right' });
    doc.line(m, y + 8, W - m, y + 8);
  });

  // Status
  y += 44;
  const colors = { Paid: [16, 185, 129], Partial: [245, 158, 11], Pending: [239, 68, 68] };
  doc.setFillColor(...(colors[fee.paymentStatus] || [100, 116, 139]));
  doc.roundedRect(m, y - 14, 84, 24, 6, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(fee.paymentStatus.toUpperCase(), m + 42, y + 2, { align: 'center' });

  // Footer
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('This is a computer-generated receipt and does not require a signature.', W / 2, doc.internal.pageSize.getHeight() - 28, { align: 'center' });

  doc.save(`Receipt-${fee.receiptNo}.pdf`);
}
