/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        rosa: {
          100: '#F2F9FD', // Fondo ultra suave (equivalente a #FDF2F5)
          200: '#D9EFFB', // Celeste pastel claro (bordes suaves / chips)
          300: '#B5E2F8', // Celeste pastel clásico
          400: '#89CFF0', // Celeste pastel saturado / hover
          600: '#2E6F9E', // Azul medio-intenso (botones o iconos destacados)
          800: '#0F294A', // Azul oscuro profundo (textos principales y contraste fuerte)
        },
        dorado: {
          400: '#D9BC5A',
          500: '#C9A227',
          600: '#A8871D',
        },
        crema: '#D9EFFB',
        tinta: '#24577b',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
