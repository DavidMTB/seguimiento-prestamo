import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { Installment } from '../types/loan';
import { formatAmount } from '../lib/format';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface AmortizationChartProps {
  installments: Installment[];
}

const STATUS_LABEL = {
  PAID: 'Pagada',
  NEXT: 'Próxima',
  PENDING: 'Pendiente',
} as const;

export function AmortizationChart({ installments }: AmortizationChartProps) {
  const labels = installments.map((row) => String(row.number));

  const data = {
    labels,
    datasets: [
      {
        label: 'Capital (K)',
        data: installments.map((row) => row.capital),
        backgroundColor: '#10B981',
        hoverBackgroundColor: '#059669',
        borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 },
        borderSkipped: false,
      },
      {
        label: 'Interés (5%)',
        data: installments.map((row) => row.interest),
        backgroundColor: '#1E3A8A',
        hoverBackgroundColor: '#172554',
        borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
        borderSkipped: false,
      },
    ],
  };

  const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#0F172A',
        titleColor: '#F8FAFC',
        bodyColor: '#E2E8F0',
        padding: 12,
        cornerRadius: 10,
        displayColors: true,
        callbacks: {
          title: (items) => {
            const idx = items[0]?.dataIndex ?? 0;
            const row = installments[idx];
            if (!row) return '';
            return `Cuota #${row.number} — ${STATUS_LABEL[row.status]}`;
          },
          label: (ctx) => {
            const val = typeof ctx.parsed.y === 'number' ? ctx.parsed.y : 0;
            return ` ${ctx.dataset.label}: ${formatAmount(val)}`;
          },
          afterBody: (items) => {
            const idx = items[0]?.dataIndex ?? 0;
            const row = installments[idx];
            if (!row) return [];
            return [
              ` Total Cuota: ${formatAmount(row.totalInstallment)}`,
              ` Deuda Inicial: ${formatAmount(row.initialDebt)}`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: {
          display: false,
        },
        ticks: {
          color: '#64748B',
          font: {
            size: 11,
            weight: 600,
          },
        },
        title: {
          display: true,
          text: 'Número de Cuota (1 a 19)',
          color: '#64748B',
          font: {
            size: 11,
            weight: 500,
          },
        },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        suggestedMax: 550,
        grid: {
          color: '#F1F5F9',
        },
        ticks: {
          color: '#64748B',
          font: {
            size: 11,
          },
          callback: (value) => formatAmount(Number(value)),
        },
      },
    },
  };

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1E3A8A]">
            Distribución por Cuota: Capital vs. Interés
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Evolución del abono a capital (verde) frente al interés sobre saldo (azul marino). Toca o pasa el cursor sobre cualquier barra.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#10B981]" />
            <span className="text-slate-700">Capital (K)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#1E3A8A]" />
            <span className="text-slate-700">Interés (5%)</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px] h-[280px] sm:h-[320px]">
          <Bar data={data} options={options} />
        </div>
      </div>
    </section>
  );
}
