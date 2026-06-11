/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--bg-primary)",
        surface: "var(--bg-card)",
        "surface-container": "var(--bg-surface)",
        "surface-container-low": "var(--bg-secondary)",
        "surface-container-high": "var(--border-light)",
        "surface-container-lowest": "var(--bg-primary)",
        "surface-bright": "var(--bg-elevated)",
        "surface-variant": "var(--bg-secondary)",
        
        primary: "var(--primary-500)",
        "primary-container": "var(--primary-light)",
        "on-primary": "var(--text-inverse)",
        "primary-fixed-dim": "var(--primary-light)",
        
        secondary: "var(--secondary-500)",
        "secondary-container": "var(--surface-tint)",
        
        tertiary: "var(--text-tertiary)",
        
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-tertiary": "var(--text-tertiary)",
        "text-inverse": "var(--text-inverse)",
        
        "on-surface": "var(--text-primary)",
        "on-surface-variant": "var(--text-secondary)",
        "on-background": "var(--text-primary)",
        
        "border-subtle": "var(--border-light)",
        "border-strong": "var(--border-medium)",
        outline: "var(--border-medium)",
        "outline-variant": "var(--border-light)",
        
        success: "var(--success)",
        warning: "var(--warning)",
        error: "var(--error)",
        "error-container": "var(--error-light)",
        
        "stat-streak-bg": "#FFF7ED",
        "stat-streak": "#EA580C",
        "stat-practice-bg": "#EFF6FF",
        "stat-practice": "#1E40AF",
        "stat-score-bg": "#ECFDF5",
        "stat-score": "#065F46",
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px",
      },
      spacing: {
        sm: "8px",
        gutter: "20px",
        "container-margin": "32px",
        xl: "40px",
        xs: "4px",
        md: "16px",
        lg: "24px",
        unit: "4px",
        "2xl": "48px",
        "3xl": "64px",
        "container-max": "1280px",
      },
      fontFamily: {
        heading: ["Outfit", "sans-serif"],
        display: ["Outfit", "sans-serif"],
        body: ["Figtree", "sans-serif"],
      },
      fontSize: {
        h1: ["40px", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "700" }],
        "label-sm": ["12px", { lineHeight: "1.4", letterSpacing: "0.02em", fontWeight: "600" }],
        h3: ["24px", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "600" }],
        h2: ["32px", { lineHeight: "1.2", letterSpacing: "-0.01em", fontWeight: "600" }],
        "body-sm": ["14px", { lineHeight: "1.5", letterSpacing: "0", fontWeight: "400" }],
        "label-md": ["14px", { lineHeight: "1.4", letterSpacing: "0.01em", fontWeight: "600" }],
        "body-lg": ["18px", { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" }],
        "body-md": ["16px", { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" }],
        "label-caps": ["12px", { lineHeight: "1.0", letterSpacing: "0.05em", fontWeight: "600" }],
      },
    },
  },
  plugins: [],
}
