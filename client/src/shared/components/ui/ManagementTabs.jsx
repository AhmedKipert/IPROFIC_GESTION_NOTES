import { Box, Tab, Tabs } from '@mui/material';

function ManagementTabs({ label, tabs, active, onChange }) {
   return (
      <Box className="workspace-tabs" sx={{ display: 'flex', overflowX: 'auto' }}>
         <Tabs
            value={active}
            onChange={(_, value) => onChange(value)}
            aria-label={label}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
               minHeight: 42,
               '& .MuiTab-root': {
                  minHeight: 42,
                  fontSize: 13,
                  fontWeight: 600,
                  textTransform: 'none',
               },
               '& .Mui-selected': { color: '#15574f', fontWeight: 700 },
               '& .MuiTabs-indicator': { height: 3, borderRadius: 3 },
            }}>
            {tabs.map((tab) => (
               <Tab
                  key={tab.id}
                  value={tab.id}
                  label={
                     <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {tab.label}
                        {tab.count !== undefined && (
                           <Box
                              component="span"
                              sx={{
                                 px: 0.9,
                                 py: 0.1,
                                 borderRadius: 999,
                                 bgcolor: active === tab.id ? '#d6eee7' : '#e8efec',
                                 color: active === tab.id ? '#15574f' : '#5f736c',
                                 fontSize: 12,
                                 fontWeight: 700,
                              }}>
                              {tab.count}
                           </Box>
                        )}
                     </Box>
                  }
               />
            ))}
         </Tabs>
      </Box>
   );
}

export { ManagementTabs };
