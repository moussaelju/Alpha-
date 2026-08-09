'use client';

import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import type { DayPoint } from '@/hooks/useDashboardStats';

interface Props {
  data: DayPoint[];
  height?: number;
}

export function ProgressChart({ data, height = 160 }: Props) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <XAxis
          dataKey="label"
          tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          interval={data.length > 10 ? Math.floor(data.length / 8) : 0}
        />
        <Tooltip
          cursor={{ fill: 'rgba(212,175,55,0.06)' }}
          contentStyle={{
            background: '#0D0D0D',
            border: '1px solid rgba(212,175,55,0.2)',
            borderRadius: 12,
            fontSize: 12,
            direction: 'rtl'
          }}
          labelFormatter={() => ''}
          formatter={(value: number) => [`${value} سؤال`, '']}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} fill="#D4AF37" maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}
