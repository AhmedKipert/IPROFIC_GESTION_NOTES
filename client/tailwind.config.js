/** @type {import('tailwindcss').Config} */
export default {
   content: ['./index.html', './src/**/*.{js,jsx}'],
   // Le CSS maison reste la base : pas de reset global Tailwind.
   corePlugins: { preflight: false },
   theme: {
      extend: {
         colors: {
            ink: '#152b31',
            muted: 'var(--muted-ink)',
            canvas: '#f4f8f7',
            brand: {
               50: '#eef8f5',
               100: '#d6eee7',
               200: '#aedacd',
               500: '#2f8b78',
               600: '#24705f',
               700: '#15574f',
               900: '#103a43',
            },
         },
         fontFamily: {
            sans: [
               'system-ui',
               '-apple-system',
               'Segoe UI',
               'Roboto',
               'Helvetica Neue',
               'Arial',
               'sans-serif',
            ],
         },
         fontSize: {
            xs: '12px',
            sm: '13px',
            md: '14px',
            base: '15px',
         },
         borderRadius: {
            panel: '14px',
         },
      },
   },
   plugins: [],
};
