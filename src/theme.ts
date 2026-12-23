/**
 * Arumpuspa — Chakra UI v3 Theme (Soft Garden Design System)
 * Place at: src/theme.ts
 * Pass `system` into <ChakraProvider value={system}> wrapped in <MotionConfig reducedMotion="user">.
 * Note: Do NOT install or mix Tailwind CSS alongside Chakra UI v3.
 */
import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react"

const config = defineConfig({
  theme: {
    tokens: {
      fonts: {
        display: { value: "'Lora', Georgia, serif" },
        heading: { value: "'Plus Jakarta Sans', system-ui, sans-serif" },
        body: { value: "'Plus Jakarta Sans', system-ui, sans-serif" },
        mono: { value: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace" },
      },
      colors: {
        garden: {
          rose: { value: "#D8A2A2" },      // Dusty Rose (accent/border)
          roseDeep: { value: "#8E5252" },  // WCAG-safe danger/lock ink (6.04:1 on #FFFFFF, 4.75:1 on #FFDCDC)
          blush: { value: "#FFDCDC" },     // Soft Petal Blush (critical/lock fill)
          cream: { value: "#FFF9D6" },     // Warm Buttercream (warning/pending fill)
          ochreDeep: { value: "#7D5A1F" }, // WCAG-safe warning ink (5.89:1 on #FFF9D6)
          sage: { value: "#8EA66B" },      // Sage Leaf (primary botanical accent; pair ONLY with dark ink #1E241B)
          sageSoft: { value: "#EDF2E4" },  // Soft sage tint surface
          sageDeep: { value: "#4A5A35" },  // WCAG-safe safe ink / button (7.49:1 on #FFFFFF & white text on it)
          ink: { value: "#1E241B" },       // Botanical Ink (15.87:1 on #FFFFFF, 5.91:1 on #8EA66B)
          inkMuted: { value: "#4E5649" },  // Secondary muted text
          canvas: { value: "#FAF9F5" },    // Warm off-white page canvas
          surface: { value: "#FFFFFF" },   // Clean card surface
          subtle: { value: "#F3F5EE" },    // Subtle input/log tint
          line: { value: "#E6E8E0" },      // Soft border/divider
          creamLine: { value: "#E7DC98" }, // Border for buttercream warnings
          glassLight: { value: "rgba(255, 255, 255, 0.74)" },
          glassNavDark: { value: "rgba(30, 36, 27, 0.38)" },
          glassBtnMedia: { value: "rgba(255, 255, 255, 0.16)" },
          glassBtnLight: { value: "rgba(255, 255, 255, 0.68)" },
          glassSage: { value: "rgba(237, 242, 228, 0.72)" },
          glassBackdrop: { value: "rgba(30, 36, 27, 0.34)" },
        },
      },
      radii: {
        input: { value: "14px" },
        card: { value: "20px" },
        panel: { value: "24px" },
        pill: { value: "9999px" },
      },
      shadows: {
        soft: { value: "0 2px 10px rgba(30, 36, 27, 0.04)" },
        floating: { value: "0 12px 32px rgba(30, 36, 27, 0.08)" },
      },
    },
    semanticTokens: {
      colors: {
        "bg.canvas": { value: "{colors.garden.canvas}" },
        "bg.surface": { value: "{colors.garden.surface}" },
        "bg.subtle": { value: "{colors.garden.subtle}" },
        "fg.default": { value: "{colors.garden.ink}" },
        "fg.muted": { value: "{colors.garden.inkMuted}" },
        "border.subtle": { value: "{colors.garden.line}" },
        "brand.solid": { value: "{colors.garden.ink}" },
        "brand.accent": { value: "{colors.garden.sage}" },
        "brand.focusRing": { value: "{colors.garden.sageDeep}" },
        "status.safe.bg": { value: "{colors.garden.sageSoft}" },
        "status.safe.fg": { value: "{colors.garden.sageDeep}" },
        "status.warn.bg": { value: "{colors.garden.cream}" },
        "status.warn.fg": { value: "{colors.garden.ochreDeep}" },
        "status.warn.border": { value: "{colors.garden.creamLine}" },
        "status.danger.bg": { value: "{colors.garden.blush}" },
        "status.danger.fg": { value: "{colors.garden.roseDeep}" },
        "status.danger.border": { value: "{colors.garden.rose}" },
      },
    },
  },
  globalCss: {
    "html": {
      WebkitTapHighlightColor: "transparent",
      overscrollBehavior: "none",
    },
    "html, body": {
      bg: "bg.canvas",
      color: "fg.default",
      fontFamily: "body",
      minHeight: "100dvh",
      overflowX: "clip",
    },
    "button, a, [role='button']": {
      touchAction: "manipulation",
    },
    "button, [role='button']": {
      userSelect: "none",
    },
    "input, textarea, select": {
      "@media (pointer: coarse)": {
        fontSize: "16px",
      },
    },
    ".tabular-nums": {
      fontVariantNumeric: "tabular-nums",
    },
  },
})

export const system = createSystem(defaultConfig, config)
