---
version: alpha
name: Chatwoot Modern Support
description: A bright, product-led SaaS system with strong blue accents, crisp cards, and editorial hero typography.
colors:
  primary: "#1875EE"
  primary-contrast: "#FFFFFF"
  secondary: "#1C2024"
  tertiary: "#E5E7EB"
  neutral: "#FFFFFF"
  neutral-50: "#F8FAFC"
  neutral-100: "#F3F4F6"
  neutral-200: "#E5E7EB"
  neutral-700: "#374151"
  surface: "#FFFFFF"
  surface-muted: "#F9FAFB"
  on-surface: "#1C2024"
  on-surface-muted: "#6B7280"
  outline: "#E5E7EB"
  shadow: "#D9DBE0"
  success: "#10B981"
  error: "#EF4444"
typography:
  headline-display:
    fontFamily: Haskoy
    fontSize: 64px
    fontWeight: 700
    lineHeight: 65.28px
    letterSpacing: -2.88px
  headline-lg:
    fontFamily: Haskoy
    fontSize: 48px
    fontWeight: 700
    lineHeight: 58px
    letterSpacing: -1.33px
  headline-md:
    fontFamily: Haskoy
    fontSize: 36px
    fontWeight: 700
    lineHeight: 43px
    letterSpacing: -1.12px
  headline-sm:
    fontFamily: Inter
    fontSize: 27px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  body-xl:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  link-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 2px
  sm: 10px
  md: 18px
  lg: 28px
  xl: 56px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.neutral-50}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
    height: "48px"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    typography: "{typography.link-sm}"
    rounded: "{rounded.none}"
    padding: "0px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "12px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  chip:
    backgroundColor: "{colors.neutral-50}"
    textColor: "{colors.on-surface-muted}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
---

# Chatwoot Modern Support

## Overview
Chatwoot presents a polished, modern SaaS brand with a clear B2B focus: fast, trustworthy, and product-led. The page feels spacious and energetic, using a bright white base, crisp borders, and a saturated blue accent to keep the interface feeling current without becoming playful. Large editorial headlines and tidy dashboard previews suggest confidence, clarity, and operational efficiency.

## Colors
- **Primary (#1875EE):** A vivid system blue used for CTAs, active states, links, and selected tabs. It carries most of the brand energy and should remain the strongest interactive color.
- **Secondary / On-surface (#1C2024):** A near-black ink for hero headlines, navigation, and body text. It creates the sharp, high-contrast reading experience seen throughout the page.
- **Neutral / Surface (#FFFFFF):** The dominant canvas color for the header, cards, and overall page background. It keeps the interface light, open, and product-focused.
- **Neutral-50 (#F8FAFC) and Neutral-100 (#F3F4F6):** Soft off-whites for hover states, subtle panel fills, and low-emphasis backgrounds.
- **Neutral-200 / Outline (#E5E7EB):** The main divider and border color for cards, buttons, and input shells. It provides structure without looking heavy.
- **On-surface-muted (#6B7280):** A calm gray for secondary text, navigation labels, and metadata.
- **Shadow (#D9DBE0):** A cool gray used as an inset or edge shadow tone to create minimal depth around controls.
- **Success (#10B981):** A restrained green suitable for status indicators, confirmation states, or availability badges.
- **Error (#EF4444):** A clear alert color reserved for destructive actions and validation errors.

## Typography
The system combines Haskoy for big, brand-forward headlines and Inter for interface and body content. Haskoy carries the hero voice with heavy 700 weights and tight negative letter spacing, giving the landing page a condensed, editorial feel at large sizes. Inter handles everything operational: body text, navigation, labels, buttons, and dashboard UI, typically in 400–600 weights for clarity and legibility.

Headlines should stay bold and compact, especially at 64px, 48px, and 36px, where the design uses reduced tracking to create a strong, confident rhythm. Body text is comfortable and readable at 20px/30px and 16px/24px, supporting long-form value propositions and in-product content. Labels and UI text should remain crisp and slightly heavier than body copy, with 12px–16px sizes used for controls, navigation, and compact metadata. There is no visible uppercase or wide-tracking branding convention; the tone is clean and sentence-case, not shouty.

## Layout
The layout uses a centered, fixed-max-width hero composition with generous horizontal breathing room and a dense product mockup anchored below the fold. Spacing follows a loose but consistent rhythm built around 2px, 10px, 18px, 28px, and 56px increments, which keeps small UI details tight while preserving large section separation. Sections should feel spacious, with substantial top padding around the hero and clear vertical separation between headings, CTAs, and product previews.

Cards and dashboard panels rely on internal padding rather than large outer margins, keeping content compact and information-rich. The interface favors aligned columns, stacked hierarchy, and controlled gutters over a fully fluid, edge-to-edge editorial layout. Use larger spacing for macro layout shifts and the smallest increments for icon-text alignment, tabs, and inline metadata.

## Elevation & Depth
The visual language is mostly flat and border-led rather than shadow-heavy. Depth is created through thin 1px outlines, inset borders, and contrast between white surfaces and the blue accent, with only subtle shadowing on elevated buttons and small badges. The result feels clean, modern, and technically precise instead of glossy or material-heavy.

Use depth sparingly: cards should read as discrete white surfaces with light borders, while primary buttons can carry a modest lift through contrast and optional soft shadow. Avoid large diffuse shadows or layered glows; hierarchy should come primarily from color, scale, and spacing.

## Shapes
The shape language is friendly but restrained, built on small to medium radii. Interactive controls and cards use an 8px corner radius, which softens the interface without making it feel casual. Larger floating elements can move slightly toward 12px or full-pill treatment, but the core system remains squared-off and professional.

Overall, the design favors rounded rectangles over circles or highly organic forms. Buttons, cards, inputs, and tabs should share this same architectural softness for consistency.

## Components
Buttons should be bold, legible, and simple. `button-primary` uses the brand blue background with white text, 16px/600 label styling, 8px radius, and a 48px height for strong CTA presence. `button-secondary` should remain white with a subtle border and very light elevation, used for secondary actions like demo requests. `button-link` is reserved for compact nav and utility actions, using no padding shell and blue text only. Hover states should deepen contrast gently rather than change shape or introduce motion-heavy effects.

Cards should feel like clean white containers with `card` styling: 12px padding, 8px radius, and a thin neutral outline. They should not appear heavy or deeply shadowed; the border is the primary boundary. Use cards for product previews, badges, and small content modules.

Inputs should mirror cards in tone: white background, 8px radius, subtle outline, and comfortable 10px–12px internal padding. Focus states should lean on the primary blue rather than dramatic glow effects. Error states should use the `error` color sparingly and clearly.

Chips and badges should be compact, rounded, and quiet. Use soft neutral or tinted surfaces with small horizontal padding and 12px label text. They are ideal for status tags, category labels, and counts without competing with primary content.

Navigation tabs and segmented areas should use strong alignment, clear active-state indication, and light dividers. The active tab treatment should rely on the primary color and a clean underline or highlighted baseline rather than a filled pill. Lists and side panels should stay dense, with small avatars, restrained dividers, and muted metadata to support scanability.

## Do's and Don'ts
- Do keep the interface bright, high-contrast, and border-driven.
- Do use Haskoy only for large marketing headlines and Inter for UI/body text.
- Do keep primary CTAs blue with 8px radius and a 48px minimum height.
- Do preserve generous whitespace around hero messaging and major section changes.
- Don't introduce dark surfaces, heavy gradients, or glassmorphism.
- Don't overuse shadows; let outlines and spacing provide structure.
- Don't make buttons or cards overly rounded or playful.
- Don't use decorative uppercase tracking for navigation or labels.

---

## TeamForge Implementation Alignment

- **Public vs. Workspace Theme Scope:** Public, marketing, legal, and authentication routes (`/`, `/privacy`, `/terms`, `/sign-in/*`, `/sign-up/*`) enforce strict bright white (`#FFFFFF`) light mode. Inside the authenticated `AppShell`, workspaces default to bright white light mode while preserving an optional dark theme toggle for users.
- **Control & CTA Sizing:** Hero, marketing, and auth CTA buttons use the `48px` (`lg`) spec height, while dense workspace toolbars, tables, and modal actions retain compact `36px–40px` (`md`) heights.
- **Ecosystem Stack:**
  - **Charts (`@bklit`):** `Bklit UI` animated SVG/D3 visualizations across `/dashboard`, `/leads`, and public `ProductShowcase` cards.
  - **Dashboards (`BoardUI`):** Targeted `react-aria-components` data tables, filters, and date/scope controls styled with Chatwoot Modern Support tokens for `/dashboard` and `/leads` analytics.
  - **Public Animations & Backgrounds (`React Bits` + `Lenis`):** React Bits navbar (`PillNav`), subtle light-mode backgrounds (`DotGrid`, `ShapeGrid`/`Waves`), text reveals (`BlurText`/`SplitText`), card/scroll transitions (`AnimatedContent`, `FadeContent`, `SpotlightCard`, `CountUp`), and `Lenis` smooth scrolling on public document-scroll pages (`prefers-reduced-motion` guarded; disabled inside `AppShell`).
