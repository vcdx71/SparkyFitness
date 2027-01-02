import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { SectionHeader } from '@/components/PageHeader';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { usePreferences } from '@/contexts/PreferencesContext';

import { useTranslation } from 'react-i18next';
import { useIsMounted } from '@/hooks/useIsMounted';
import { YearBoundaryLines } from '@/components/YearBoundaryLines';
import { dateAxisPoints } from '@/utils/yearBoundaryLines';
interface StressDataPoint {
  time: string;
  stress_level: number;
}

interface StressChartProps {
  data: StressDataPoint[];
  title: string;
}

const StressChart = ({ data, title }: StressChartProps) => {
  const { t } = useTranslation();
  const { formatTime, formatDateInUserTimezone, timezone } = usePreferences();
  const isMounted = useIsMounted();

  // Filter out data points where 'data' is -1 or -2 (Garmin's way of indicating no data)
  const filteredData = data.filter((point) => point.stress_level >= 0);

  // Format data for recharts
  const formattedData = filteredData.map((point) => ({
    time: point.time,
    Stress: point.stress_level,
  }));
  const formatTimestamp = (time: string) =>
    `${formatDateInUserTimezone(time, 'MMM dd, yyyy', { asInstant: true })} ${formatTime(time, { asInstant: true })}`;

  if (!isMounted) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            icon={Activity}
            tone="amber"
            eyebrow={t('pageHeader.eyebrows.reports', 'Reports')}
            title={title}
          />
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center bg-muted/35 border border-dashed border-border/70 rounded-xl">
            <span className="text-xs text-muted-foreground">
              {t(
                'reports.stressChart.loadingStressData',
                'Loading stress data...'
              )}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <SectionHeader
          icon={Activity}
          tone="amber"
          eyebrow={t('pageHeader.eyebrows.reports', 'Reports')}
          title={title}
        />
      </CardHeader>
      <CardContent>
        {formattedData.length > 0 ? (
          <ResponsiveContainer
            width="100%"
            height={300}
            minWidth={0}
            minHeight={0}
            debounce={100}
          >
            <BarChart
              data={formattedData}
              margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--border))"
              />
              <YearBoundaryLines
                points={dateAxisPoints(
                  formattedData.map((point) => point.time)
                )}
                mode="point"
                timezone={timezone}
              />
              <XAxis
                dataKey="time"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                tickFormatter={(time: string) =>
                  `${formatDateInUserTimezone(time, 'MMM dd', { asInstant: true })} ${formatTime(time, { asInstant: true })}`
                }
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '0.75rem',
                  color: 'hsl(var(--popover-foreground))',
                }}
                labelFormatter={(value) => formatTimestamp(String(value))}
              />
              <Bar dataKey="Stress" fill="#FC8A15" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 py-10 text-center text-sm text-muted-foreground">
            {t(
              'reports.stressChart.noStressDataAvailableFor',
              'No stress data available for this period.'
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default StressChart;
