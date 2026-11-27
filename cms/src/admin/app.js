// Admin panel customisation: Arabic UI available + Naseej Al Jute brand colours.
const config = {
  locales: ['ar'],
  theme: {
    light: {
      colors: {
        primary100: '#FDF3E6',
        primary200: '#F6D8AE',
        primary500: '#E8952A',
        primary600: '#C97B17',
        primary700: '#A9650F',
        buttonPrimary500: '#E8952A',
        buttonPrimary600: '#C97B17',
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
