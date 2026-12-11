/*
 * Copyright (C) 2026 - present Instructure, Inc.
 *
 * This file is part of Canvas.
 *
 * Canvas is free software: you can redistribute it and/or modify it under
 * the terms of the GNU Affero General Public License as published by the Free
 * Software Foundation, version 3 of the License.
 *
 * Canvas is distributed in the hope that it will be useful, but WITHOUT ANY
 * WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR
 * A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License along
 * with this program. If not, see <http://www.gnu.org/licenses/>.
 */

// The dark palette for InstUI components. See doc/dark_mode.md.
//
// InstUI components get their colors from theme.colors.contrasts, so the dark
// theme gives each of those shades a dark value with the same role: white1010
// is the page, grey125125 is body text, and so on. Colored shades become
// lighter so they still read as text on the dark page; text on top of them
// (white1010) becomes dark. The values come from app/stylesheets/
// dark_palette.json, which the stylesheets use too.
//
// Text meets WCAG AA against the page and the secondary surface in the dark
// theme, and AAA in the high contrast version.

import type {ThemeOrOverride} from '@instructure/emotion/types/EmotionTypes'
import {contrast, lighten} from '@instructure/ui-color-utils'
import darkPaletteJson from '../../../app/stylesheets/dark_palette.json'

type Contrasts = Record<string, string>

// The colors are defined once, in app/stylesheets/dark_palette.json. The CSS
// reads them through the generated base/_dark_palette.scss, so what is checked
// for contrast is what is drawn. In the JSON, a value like "@surface" means "the
// same color as the base color named surface".
type PaletteJson = {
  colors: Record<string, string>
  instui: Record<string, string>
  brand: Record<string, string>
}

function resolve(values: Record<string, string>, colors: Record<string, string>): Contrasts {
  const resolved: Contrasts = {}
  for (const [key, value] of Object.entries(values)) {
    if (value.startsWith('@')) {
      const color = colors[value.slice(1)]
      if (color === undefined) throw new Error(`dark_palette.json: ${key} refers to ${value}`)
      resolved[key] = color
    } else {
      resolved[key] = value
    }
  }
  return resolved
}

const palettes = darkPaletteJson.palettes as Record<string, PaletteJson>

export const darkContrasts: Contrasts = resolve(palettes.dark.instui, palettes.dark.colors)

export const darkHighContrastContrasts: Contrasts = resolve(
  palettes.dark_high_contrast.instui,
  palettes.dark_high_contrast.colors,
)

// Canvas's default dark accents, the same as the CSS ones. Schools will set
// their own in their dark theme (phase 3 of doc/dark_mode.md). The global
// navigation keeps the school's light theme colors, as it does in CSS.
export const darkBrandVariables: Record<string, string> = resolve(
  palettes.dark.brand,
  palettes.dark.colors,
)

export const darkHighContrastBrandVariables: Record<string, string> = resolve(
  palettes.dark_high_contrast.brand,
  palettes.dark_high_contrast.colors,
)

// The same as getUIColors in @instructure/ui-themes, which isn't exported.
function getUIColors(c: Contrasts) {
  return {
    surfacePagePrimary: c.white1010,
    surfacePageSecondary: c.grey1111,
    surfaceCardPrimary: c.white1010,
    surfaceCardSecondary: c.grey1111,
    surfaceDark: c.grey100100,
    textTitle: c.grey125125,
    textDescription: c.grey125125,
    textBody: c.grey125125,
    textTimestamp: c.grey5782,
    textAuthor: c.grey5782,
    textDatapoint: c.grey5782,
    textLink: c.blue5782,
    textPlaceholder: c.grey2424,
    textSuccess: c.green5782,
    textWarning: c.orange5782,
    textError: c.red5782,
    lineStroke: c.grey1424,
    lineDivider: c.grey1214,
    surfaceOverlayGrey: c.grey100100op75,
    surfaceOverlayWhite: c.white1010op75,
    surfaceAttention: c.blue4570,
    surfaceSuccess: c.green4570,
    surfaceWarning: c.orange4570,
    surfaceError: c.red4570,
    surfaceDivider: c.grey1214,
    textSurfaceColored: c.white1010,
    iconDefault: c.grey125125,
    iconSuccess: c.green4570,
    iconWarning: c.orange4570,
    iconError: c.red4570,
    iconSurfaceColored: c.white1010,
    lineConnector: c.grey1424,
  }
}

// The canvas theme gives two components colors made by darkening a brand
// color, which works only on a light page: outline primary buttons use the
// darkened button fill as their text, and links darken on hover. In dark they
// use the link colors instead.
//
// Mask, the backdrop behind modals, is always 75% white rather than a theme
// color, which turns a dark page light gray. In dark it dims the page instead,
// as --ic-color-overlay does for jQuery UI dialogs.
function getComponentOverrides(contrasts: Contrasts, brand: Record<string, string>) {
  return {
    BaseButton: {
      primaryGhostColor: brand['ic-link-color'],
      primaryGhostBorderColor: brand['ic-link-color'],
      primaryGhostHoverBackground: contrasts.blue1212,
    },
    Link: {
      hoverColor: contrasts.blue5782,
    },
    Mask: {
      background: contrasts.grey100100op75,
    },
  }
}

/**
 * Lightens a color picked for light pages, such as a course color, until it
 * can be read as text on the dark page. Use it only for text: the same colors
 * also fill areas under white text, which needs them dark.
 * (User#apply_contrast darkens course colors for light high contrast.)
 */
export function readableOnDark(color: string, highContrast: boolean): string {
  const page = highContrast ? darkHighContrastContrasts.white1010 : darkContrasts.white1010
  const minimum = highContrast ? 7 : 4.5
  let readable = color
  for (let percent = 5; contrast(readable, page) < minimum && percent <= 100; percent += 5) {
    readable = lighten(color, percent)
  }
  return readable
}

type ThemeParts = {colors?: Record<string, unknown>; componentOverrides?: Record<string, object>}

/**
 * Returns the theme with the dark palette in place of the light one. Typography,
 * spacing and the rest are kept. `schoolColors` are the brand variables from the
 * school's dark theme.
 */
export function applyDarkColorScheme(
  theme: ThemeOrOverride,
  highContrast: boolean,
  schoolColors: Record<string, string> = {},
): ThemeOrOverride {
  const contrasts = highContrast ? darkHighContrastContrasts : darkContrasts
  // A school's dark theme replaces Canvas's default dark accents. High contrast
  // always uses Canvas's colors, as it does for the light theme.
  const brand = highContrast
    ? darkHighContrastBrandVariables
    : {...darkBrandVariables, ...schoolColors}
  const {colors = {}, componentOverrides = {}} = theme as ThemeParts
  const overrides = getComponentOverrides(contrasts, brand)
  return {
    ...theme,
    colors: {
      ...colors,
      contrasts: {...(colors.contrasts as Contrasts | undefined), ...contrasts},
      ui: getUIColors(contrasts),
    },
    ...brand,
    componentOverrides: {
      ...componentOverrides,
      BaseButton: {...componentOverrides.BaseButton, ...overrides.BaseButton},
      Link: {...componentOverrides.Link, ...overrides.Link},
      Mask: {...componentOverrides.Mask, ...overrides.Mask},
    },
  } as ThemeOrOverride
}
