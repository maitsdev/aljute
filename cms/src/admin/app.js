// Admin panel customisation: Arabic UI available + Naseej Al Jute navy & gold brand colours.
const config = {
  locales: ['ar'],
  theme: {
    light: {
      colors: {
        primary100: '#F2F5FA',
        primary200: '#C9D3E6',
        primary500: '#1B3765',
        primary600: '#12284A',
        primary700: '#0B1B33',
        buttonPrimary500: '#1B3765',
        buttonPrimary600: '#0B1B33',
      },
    },
  },
  translations: {
    ar: { 'Auth.form.welcome.title': 'مرحباً بك في نسيج الجوت', 'Auth.form.welcome.subtitle': 'سجّل الدخول إلى لوحة التحكم' },
    en: { 'Auth.form.welcome.title': 'Welcome to Naseej Al Jute', 'Auth.form.welcome.subtitle': 'Log in to the admin panel' },
  },
  tutorials: false,
  notifications: { releases: false },
};

const bootstrap = () => {};

export default { config, bootstrap };
