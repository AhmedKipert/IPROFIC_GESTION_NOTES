import { Card, CardActionArea } from '@mui/material';
import { ArrowUpRight } from 'lucide-react';

function MetricCard({ label, value, icon, onClick }) {
   const Icon = icon;
   const content = (
      <>
         <div className="metric-card-top">
            <span className="metric-card-icon" aria-hidden="true">
               <Icon size={18} strokeWidth={1.8} />
            </span>
            {onClick && (
               <span className="metric-card-arrow" aria-hidden="true">
                  <ArrowUpRight size={14} strokeWidth={2} />
               </span>
            )}
         </div>
         <p>{label}</p>
         <strong>{value ?? '—'}</strong>
         {onClick && (
            <span className="metric-card-hint">Ouvrir la rubrique</span>
         )}
      </>
   );

   if (onClick) {
      return (
         <Card className="metric-card metric-card-action" variant="outlined">
            <CardActionArea
               onClick={onClick}
               aria-label={`${label} : ${value ?? 'aucune donnée'}. Ouvrir la rubrique`}>
               {content}
            </CardActionArea>
         </Card>
      );
   }

   return (
      <Card className="metric-card" variant="outlined">
         {content}
      </Card>
   );
}

export { MetricCard };
