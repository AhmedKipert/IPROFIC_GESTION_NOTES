import { useEffect, useState } from 'react';
import { Alert, Box, LinearProgress, MenuItem, TextField, Typography } from '@mui/material';
import {
   Bar,
   BarChart,
   CartesianGrid,
   Cell,
   Legend,
   Line,
   LineChart,
   Pie,
   PieChart,
   ResponsiveContainer,
   Tooltip,
   XAxis,
   YAxis,
} from 'recharts';
import { ChartNoAxesCombined } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { MetricCard } from '../../../shared/components/ui/MetricCard.jsx';

const CHART_COLORS = [
   '#2f7d6b',
   '#4aa88c',
   '#78c4a8',
   '#a9ddc7',
   '#d3ece1',
   '#d99a3a',
   '#8b6bb1',
];

const tooltipStyle = {
   borderRadius: 10,
   border: '1px solid #d8e6e0',
   fontSize: 12,
};

function ChartContent({ chart }) {
   if (!chart.data?.length) {
      return <p className="muted">Aucune donnée disponible pour cette période.</p>;
   }

   if (chart.type === 'donut') {
      return (
         <ResponsiveContainer width="100%" height={260}>
            <PieChart>
               <Pie
                  data={chart.data}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="48%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={2}
                  labelLine={false}>
                  {chart.data.map((entry, index) => (
                     <Cell
                        key={entry.label}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                     />
                  ))}
               </Pie>
               <Tooltip contentStyle={tooltipStyle} />
               <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
         </ResponsiveContainer>
      );
   }

   if (chart.type === 'line') {
      return (
         <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chart.data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
               <CartesianGrid strokeDasharray="3 3" stroke="#e6efe9" />
               <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={24} />
               <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
               <Tooltip contentStyle={tooltipStyle} />
               <Line
                  type="monotone"
                  dataKey="value"
                  name="Événements"
                  stroke="#2f7d6b"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
               />
            </LineChart>
         </ResponsiveContainer>
      );
   }

   const keys = chart.dataKeys || [{ key: 'value', label: 'Valeur' }];
   return (
      <ResponsiveContainer width="100%" height={260}>
         <BarChart data={chart.data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e6efe9" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            {keys.map((key, index) => (
               <Bar
                  key={key.key}
                  dataKey={key.key}
                  name={key.label}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                  radius={[5, 5, 0, 0]}
               />
            ))}
         </BarChart>
      </ResponsiveContainer>
   );
}

function StatsPanel({ token, initialYearId = '' }) {
   const [academicYear, setAcademicYear] = useState(initialYearId);
   const [stats, setStats] = useState(null);
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState('');

   useEffect(() => {
      let active = true;
      setLoading(true);
      setError('');
      const query = academicYear ? `?academicYear=${academicYear}` : '';
      apiRequest(`/stats/me${query}`, { token })
         .then((data) => {
            if (!active) return;
            setStats(data);
            if (!academicYear && data.selectedAcademicYearId) {
               setAcademicYear(data.selectedAcademicYearId);
            }
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoading(false);
         });
      return () => {
         active = false;
      };
   }, [token, academicYear]);

   return (
      <div className="stats-panel">
         <Box className="stats-toolbar">
            <Box>
               <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                  Statistiques de votre espace
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  Indicateurs et répartitions calculés sur l’année sélectionnée.
               </Typography>
            </Box>
            <TextField
               select
               size="small"
               label="Année scolaire"
               value={academicYear}
               onChange={(event) => setAcademicYear(event.target.value)}
               disabled={loading}
               sx={{ minWidth: 210 }}>
               {(stats?.academicYears || []).map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                     {year.label}
                     {year.status === 'ACTIVE' ? ' · En cours' : ''}
                  </MenuItem>
               ))}
            </TextField>
         </Box>

         {loading && <LinearProgress className="mb-4" />}
         {error && <Alert severity="error" className="mb-4">{error}</Alert>}

         {stats && (
            <>
               <div className="metric-grid">
                  {stats.metrics.map((metric) => (
                     <MetricCard
                        key={metric.label}
                        label={metric.label}
                        value={metric.value}
                        icon={ChartNoAxesCombined}
                     />
                  ))}
               </div>

               <div className="stats-chart-grid">
                  {stats.charts.map((chart) => (
                     <section key={chart.key} className="stats-chart-card">
                        <h4>{chart.title}</h4>
                        <div className="stats-chart-body">
                           <ChartContent chart={chart} />
                        </div>
                     </section>
                  ))}
               </div>
            </>
         )}
      </div>
   );
}

export { StatsPanel };
