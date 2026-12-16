import type { Installment, InstallmentStatus, LoanConfig, LoanSummary } from '../types/loan';
import { round2 } from './amortization';
import { formatAmount, formatDateDisplay, getTodayIsoDate } from './format';

const STATUS_LABELS: Record<InstallmentStatus, string> = {
  PAID: 'Pagada',
  NEXT: 'Próxima',
  PENDING: 'Pendiente',
};

export async function exportLoanToPdf(
  installments: Installment[],
  config: LoanConfig,
  summary: LoanSummary,
): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const todayStr = formatDateDisplay(getTodayIsoDate());
  const nowTime = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Header banner
  doc.setFillColor(30, 58, 138); // #1E3A8A
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Seguimiento de Préstamo — Estado de Cuenta', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Referencia: ${config.borrowerName}   |   Generado: ${todayStr} ${nowTime}`,
    14,
    22,
  );
  doc.text(
    `Capital: ${formatAmount(config.principal)}   |   Tasa: ${(config.interestRate * 100).toFixed(0)}% mensual sobre saldo   |   Cuota fija: ${formatAmount(config.fixedInstallment)}`,
    14,
    27.5,
  );

  // Executive KPI Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Resumen Ejecutivo', 14, 41);

  autoTable(doc, {
    startY: 44,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [30, 58, 138],
      fontStyle: 'bold',
    },
    head: [
      [
        'Cuotas Pagadas',
        'Capital Recuperado',
        'Saldo Pendiente',
        'Interés Total',
        'Retorno Total',
      ],
    ],
    body: [
      [
        `${summary.paidInstallmentsCount} de ${summary.totalInstallments} (${summary.progressPercentage.toFixed(1)}%)`,
        formatAmount(summary.recoveredCapital),
        formatAmount(summary.pendingBalance),
        formatAmount(summary.totalInterest),
        formatAmount(summary.totalReturn),
      ],
    ],
  });

  const summaryTableFinalY =
    (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Tabla de Amortización (19 Cuotas)', 14, summaryTableFinalY + 9);

  const bodyRows = installments.map((row) => [
    String(row.number),
    formatAmount(row.initialDebt),
    formatAmount(row.interest),
    formatAmount(row.capital),
    formatAmount(row.totalInstallment),
    STATUS_LABELS[row.status],
    formatDateDisplay(row.paidDate),
    row.operationCode || '—',
  ]);

  autoTable(doc, {
    startY: summaryTableFinalY + 12,
    theme: 'striped',
    styles: {
      fontSize: 8,
      cellPadding: 2.4,
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 13 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right', textColor: [5, 150, 105], fontStyle: 'bold' },
      4: { halign: 'right', fontStyle: 'bold' },
      5: { halign: 'center' },
      6: { halign: 'center' },
      7: { halign: 'left' },
    },
    head: [
      [
        'Cuota',
        'Deuda Inicial',
        'Interés (5%)',
        'Capital (K)',
        'Total Cuota',
        'Estado',
        'Fecha Pago',
        'N° Operación',
      ],
    ],
    body: bodyRows,
    foot: [
      [
        'TOTAL',
        '—',
        formatAmount(summary.totalInterest),
        formatAmount(summary.totalPrincipal),
        formatAmount(summary.totalReturn),
        `${summary.paidInstallmentsCount}/${summary.totalInstallments}`,
        '',
        '',
      ],
    ],
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 5) {
        const text = String(data.cell.raw);
        if (text === 'Pagada') {
          data.cell.styles.textColor = [5, 150, 105];
          data.cell.styles.fontStyle = 'bold';
        } else if (text === 'Próxima') {
          data.cell.styles.textColor = [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [100, 116, 139];
        }
      }
    },
  });

  doc.save(`Seguimiento_Prestamo_${getTodayIsoDate()}.pdf`);
}

export async function exportLoanToExcel(
  installments: Installment[],
  config: LoanConfig,
  summary: LoanSummary,
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const scheduleHeader = [
    'Cuota',
    'Deuda Inicial',
    'Interés (5%)',
    'Capital (K)',
    'Total Cuota',
    'Nuevo Saldo',
    'Estado',
    'Fecha de Pago',
    'Monto Recibido',
    'N° Operación',
    'Comprobante',
  ];

  const scheduleRows = installments.map((row) => [
    row.number,
    row.initialDebt,
    row.interest,
    row.capital,
    row.totalInstallment,
    round2(row.initialDebt - row.capital),
    STATUS_LABELS[row.status],
    row.paidDate ? formatDateDisplay(row.paidDate) : '',
    row.status === 'PAID' ? (row.paidAmount ?? row.totalInstallment) : '',
    row.operationCode ?? '',
    row.receiptUrl ? 'Adjunto' : '',
  ]);

  const totalsRow = [
    'TOTALES',
    '',
    summary.totalInterest,
    summary.totalPrincipal,
    summary.totalReturn,
    0,
    `${summary.paidInstallmentsCount}/${summary.totalInstallments} Pagadas`,
    '',
    summary.totalPaidAmount,
    '',
    '',
  ];

  const scheduleSheet = XLSX.utils.aoa_to_sheet([
    scheduleHeader,
    ...scheduleRows,
    totalsRow,
  ]);

  scheduleSheet['!cols'] = [
    { wch: 8 },
    { wch: 15 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 14 },
    { wch: 15 },
    { wch: 22 },
    { wch: 13 },
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet([
    ['Seguimiento de Préstamo — Resumen Ejecutivo', ''],
    ['Referencia / Prestatario', config.borrowerName],
    ['Fecha de Generación', formatDateDisplay(getTodayIsoDate())],
    ['Capital Inicial Prestado', config.principal],
    ['Tasa de Interés por Cuota', `${(config.interestRate * 100).toFixed(0)}%`],
    ['Cuota Fija Pactada', config.fixedInstallment],
    ['Interés Total Proyectado', summary.totalInterest],
    ['Total a Recibir', summary.totalReturn],
    ['Cuotas Pagadas', `${summary.paidInstallmentsCount} de ${summary.totalInstallments}`],
    ['Porcentaje Recuperado', `${summary.progressPercentage}%`],
    ['Capital Recuperado', summary.recoveredCapital],
    ['Saldo Pendiente', summary.pendingBalance],
    ['Próxima Cuota', summary.nextInstallment ? summary.nextInstallment.totalInstallment : 0],
  ]);

  summarySheet['!cols'] = [{ wch: 28 }, { wch: 22 }];

  XLSX.utils.book_append_sheet(wb, scheduleSheet, 'Tabla de Amortización');
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumen');

  XLSX.writeFile(wb, `Seguimiento_Prestamo_${getTodayIsoDate()}.xlsx`);
}

export function buildWhatsAppShareMessage(
  config: LoanConfig,
  summary: LoanSummary,
  publicUrl: string,
): string {
  const lines = [
    `📊 *Seguimiento de Préstamo* (${config.borrowerName})`,
    `Consulta en tiempo real el cronograma, avance y comprobantes de pago aquí:`,
    `🔗 ${publicUrl}`,
  ];

  if (config.pinEnabled) {
    lines.push(`🔐 *PIN de acceso:* ${config.accessPin}`);
  }

  lines.push(
    `✅ *Avance:* ${summary.paidInstallmentsCount} de ${summary.totalInstallments} cuotas pagadas (${summary.progressPercentage.toFixed(1)}% capital recuperado)`,
  );

  if (summary.nextInstallment) {
    lines.push(
      `🗓️ *Próxima cuota (#${summary.nextInstallment.number}):* ${formatAmount(summary.nextInstallment.totalInstallment)} | Saldo pendiente: ${formatAmount(summary.pendingBalance)}`,
    );
  } else {
    lines.push(`🎉 *Estado:* Préstamo 100% cancelado`);
  }

  return lines.join('\n');
}
