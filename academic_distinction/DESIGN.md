---
name: Academic Distinction
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#434655'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#515f74'
  on-secondary: '#ffffff'
  secondary-container: '#d5e3fc'
  on-secondary-container: '#57657a'
  tertiary: '#475668'
  on-tertiary: '#ffffff'
  tertiary-container: '#5f6e82'
  on-tertiary-container: '#e8f1ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#d5e3fc'
  secondary-fixed-dim: '#b9c7df'
  on-secondary-fixed: '#0d1c2e'
  on-secondary-fixed-variant: '#3a485b'
  tertiary-fixed: '#d4e4fa'
  tertiary-fixed-dim: '#b9c8de'
  on-tertiary-fixed: '#0d1c2d'
  on-tertiary-fixed-variant: '#39485a'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  container-max: 1120px
  gutter: 24px
  margin-mobile: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
  section-padding: 80px
---

## Brand & Style
The design system is engineered for the modern scholar, researcher, and academic professional. It balances intellectual rigor with contemporary digital aesthetics—a style described as "Academic Chic." The personality is authoritative yet accessible, emphasizing clarity of thought through clarity of interface.

The design movement is **Refined Minimalism** with subtle **Glassmorphic** accents. It prioritizes high-density information without visual clutter, utilizing expansive whitespace to allow research and publications to breathe. The emotional response is one of trust, precision, and quiet sophistication.

## Colors
The palette is rooted in a "Scholar Blue" primary, symbolizing institutional reliability. The background remains a pristine white to maximize readability for long-form academic text. 

Surfaces are defined by a hierarchy of cool neutrals:
- **Primary:** High-fidelity blue for links, primary actions, and brand markers.
- **Secondary/Neutral:** Slates and grays used for metadata, citations, and secondary text.
- **Surface:** Pure white (#ffffff) for the main body, transitioning to a soft slate-white (#f8fafc) for background sections to provide subtle structural contrast.
- **Accents:** Borders are kept thin and low-contrast to avoid visual noise.

## Typography
Inter is utilized across all levels to maintain a systematic, functional appearance. The typographic hierarchy is strictly enforced to guide the reader through complex hierarchies of information (e.g., Department > Lab > Research Paper).

- **Headlines:** Use tight letter spacing and bold weights to provide a sturdy anchor for content sections.
- **Body Text:** Generous line heights are applied to enhance legibility for abstracts and CV entries. 
- **Labels:** Small caps or slightly increased letter spacing are used for metadata like "Date Published" or "Citations" to distinguish them from prose.

## Layout & Spacing
The layout follows a **Fixed Grid** philosophy for desktop to maintain a professional, "published" feel, centering the content with wide margins.

- **Desktop:** 12-column grid with a 1120px max-width. Large 80px vertical padding between major research sections.
- **Tablet:** 8-column grid with 32px side margins.
- **Mobile:** 4-column fluid grid. Section padding reduces to 48px to maintain momentum.
- **Rhythm:** An 8px base unit governs all internal padding and component heights, ensuring a rigorous, mathematical alignment across the portfolio.

## Elevation & Depth
This design system avoids heavy drop shadows in favor of **Tonal Layering** and **Low-Contrast Outlines**.

- **Surface Definition:** Sections are separated by 1px solid borders in a light slate (#e2e8f0).
- **Shadows:** When used (e.g., on a hovered paper card), shadows should be "ambient"—highly diffused, with a 10-15% opacity blue-tinted gray and a large 20px+ blur radius.
- **Glassmorphism:** Navigation bars and floating menus utilize a "Light Frost" effect: a white semi-transparent background (rgba(255, 255, 255, 0.7)) with a high-density backdrop blur (20px). This maintains context of the scroll position while keeping text readable.

## Shapes
The shape language is **Soft (Level 1)**. This adds a hint of approachability to the academic structure without appearing overly "app-like" or casual.

- **Small Components:** Checkboxes and small tags use a 0.25rem radius.
- **Cards & Sections:** Publication cards and image containers use 0.5rem (rounded-lg).
- **Interactive Elements:** Buttons maintain a professional rectangular bias with only slight 4px corner rounding.

## Components
- **Buttons:** Primary buttons are solid "Scholar Blue" with white text. Secondary buttons use a "Ghost" style—1px slate borders and no fill, emphasizing a clean profile.
- **Publication Cards:** White background with a subtle #e2e8f0 border. On hover, the border color shifts to the primary blue and a soft ambient shadow appears.
- **Tags/Chips:** Used for research interests or keywords. These feature a light slate background (#f1f5f9) and charcoal text, with no border.
- **Input Fields:** Minimalist design with a 1px bottom-only border or a full subtle stroke that thickens slightly on focus.
- **Navigation:** A top-pinned glassmorphic bar. Links use "Label-MD" typography with a subtle underline transition on hover.
- **Lists:** Publication lists use generous vertical spacing (stack-md) with a horizontal separator line between entries to mimic a traditional bibliography format.