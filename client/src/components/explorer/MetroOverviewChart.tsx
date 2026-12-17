import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { Card } from '../ui/primitives';
import { formatReach } from '../../utils/format';

interface MetroOverviewChartProps {
  metros: Array<{
    key: string;
    metro: string;
    color: string;
    grossUsers: number;
    sharePct: number;
  }>;
  totalMetroGross: number;
  note: string;
}

export const MetroOverviewChart: React.FC<MetroOverviewChartProps> = ({
  metros,
  totalMetroGross,
  note,
}) => {
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Top 8 Metros Reach Distribution (Matching Inventory)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gross filtered reach across metros:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {formatReach(totalMetroGross)}
            </strong>
          </p>
        </div>
        <span
          className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] px-2.5 py-1 rounded-full"
          title={note}
        >
          <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          Gross reach (may overlap across properties)
        </span>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={metros} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="metro"
              tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatReach(v)}
              tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip
              formatter={(value: number, _name, item) => [
                `${formatReach(value)} (${item.payload.sharePct}%)`,
                'Gross Metro Reach',
              ]}
              contentStyle={{
                fontSize: '12px',
                borderRadius: '10px',
                backgroundColor: 'var(--tooltip-bg)',
                border: '1px solid var(--tooltip-border)',
                color: 'var(--text-primary)',
              }}
            />
            <Bar dataKey="grossUsers" radius={[6, 6, 0, 0]} maxBarSize={44}>
              {metros.map((m) => (
                <Cell key={m.key} fill={m.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
