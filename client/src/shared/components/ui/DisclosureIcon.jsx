import { Minus, Plus } from 'lucide-react';

function DisclosureIcon() {
   return (
      <span className="disclosure-icon" aria-hidden="true">
         <Plus size={14} strokeWidth={2.2} className="disclosure-plus" />
         <Minus size={14} strokeWidth={2.2} className="disclosure-minus" />
      </span>
   );
}

export { DisclosureIcon };
