import {
   createTheme,
   StyledEngineProvider,
   ThemeProvider as MuiThemeProvider,
} from '@mui/material/styles';

const theme = createTheme({
   palette: {
      mode: 'light',
      primary: { main: '#24705f', dark: '#15574f', light: '#aedacd' },
      secondary: { main: '#103a43' },
      background: { default: '#f4f8f7', paper: '#ffffff' },
      text: { primary: '#152b31', secondary: '#5f736c' },
      success: { main: '#2f8b78' },
   },
   shape: { borderRadius: 12 },
   typography: {
      fontFamily:
         'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      fontSize: 14,
      button: { textTransform: 'none', fontWeight: 600 },
      h1: { fontSize: '1.35rem', fontWeight: 700 },
      h2: { fontSize: '1.2rem', fontWeight: 700 },
      h3: { fontSize: '1.1rem', fontWeight: 700 },
   },
   components: {
      MuiButton: {
         styleOverrides: { root: { boxShadow: 'none' } },
      },
      MuiPaper: {
         styleOverrides: { root: { borderRadius: 14 } },
      },
      MuiAlert: {
         styleOverrides: { root: { borderRadius: 10, fontSize: '13px' } },
      },
   },
});

/** Thème MUI aligné sur les tokens CSS historiques de l'application. */
export function ThemeProvider({ children }) {
   return (
      <StyledEngineProvider injectFirst>
         <MuiThemeProvider theme={theme}>{children}</MuiThemeProvider>
      </StyledEngineProvider>
   );
}
