

function ManagementTabs({ label, tabs, active, onChange }) {
   return (
      <nav className="workspace-tabs" aria-label={label} role="tablist">
         {tabs.map((tab) => (
            <button
               key={tab.id}
               type="button"
               role="tab"
               aria-selected={active === tab.id}
               className={
                  active === tab.id ? 'workspace-tab active' : 'workspace-tab'
               }
               onClick={() => onChange(tab.id)}>
               {tab.label}
               <span>{tab.count}</span>
            </button>
         ))}
      </nav>
   );
}

export { ManagementTabs };
