const isDev = import.meta.env.DEV;

export function installConsoleGuards() {
  if (isDev || typeof window === 'undefined') return;
  console.log = () => {};
  console.debug = () => {};
}

export const logger = {
  debug: (...args) => {
    if (isDev) console.debug(...args);
  },
  info: (...args) => {
    if (isDev) console.log(...args);
  },
  warn: (...args) => {
    console.warn(...args);
  },
  error: (...args) => {
    console.error(...args);
  },
};
