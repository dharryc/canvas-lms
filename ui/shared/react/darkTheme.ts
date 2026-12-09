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
// (white1010) becomes dark. The base colors match app/stylesheets/base/
// _color_scheme.scss and must stay in step with it.
//
// Text meets WCAG AA against the page and the secondary surface in the dark
// theme, and AAA in the high contrast version.

import type {ThemeOrOverride} from '@instructure/emotion/types/EmotionTypes'
import {contrast, lighten} from '@instructure/ui-color-utils'

type Contrasts = Record<string, string>

export const darkContrasts: Contrasts = {
  white1010: '#1B2330',
  white1010op75: '#1B2330BF',
  grey1111: '#253443',
  grey1214: '#2E3E4E',
  grey1424: '#7D8A94',
  grey2424: '#9EA6AD',
  grey3045: '#8D959F',
  grey4570: '#9EA6AD',
  grey5782: '#C7CDD1',
  grey100100: '#D7DADE',
  // Masks behind modals stay dark.
  grey100100op75: '#0B0F14BF',
  grey125125: '#FFFFFF',
  blue1212: '#1B3450',
  blue4570: '#64A6DA',
  blue5782: '#7FB5E0',
  green1212: '#19352A',
  green4570: '#51AE79',
  green5782: '#77BF96',
  orange1212: '#43301F',
  orange3045: '#F17B3A',
  orange4570: '#DF8654',
  orange5782: '#E69F78',
  red1212: '#462528',
  red4570: '#F0777A',
  red5782: '#F39698',
  violet1212: '#392A47',
  violet4570: '#BB8AD1',
  violet5790: '#C9A1DA',
  sea4570: '#4FA9B1',
  sea5790: '#75BCC2',
}

export const darkHighContrastContrasts: Contrasts = {
  white1010: '#0B0F14',
  white1010op75: '#0B0F14BF',
  grey1111: '#1A2128',
  grey1214: '#3A4C5E',
  grey1424: '#8B969E',
  grey2424: '#C7CDD1',
  grey3045: '#A9B1B8',
  grey4570: '#C7CDD1',
  grey5782: '#D7DADE',
  grey100100: '#E8EAEC',
  grey100100op75: '#000000BF',
  grey125125: '#FFFFFF',
  blue1212: '#13263A',
  blue4570: '#7DB8E8',
  blue5782: '#A6CFF0',
  green1212: '#0E231A',
  green4570: '#6FBC90',
  green5782: '#89C8A4',
  orange1212: '#2E1F12',
  orange3045: '#F4945E',
  orange4570: '#E59B73',
  orange5782: '#E9AC8A',
  red1212: '#301619',
  red4570: '#F39294',
  red5782: '#F5A5A7',
  violet1212: '#261B30',
  violet4570: '#C79ED9',
  violet5790: '#D0AFDF',
  sea4570: '#6EB8BF',
  sea5790: '#87C4CA',
}

// Canvas's default dark accents, the same as the CSS ones. Schools will set
// their own in their dark theme (phase 3 of doc/dark_mode.md). The global
// navigation keeps the school's light theme colors, as it does in CSS.
export const darkBrandVariables: Record<string, string> = {
  'ic-brand-primary': '#64A6DA',
  'ic-brand-font-color-dark': '#FFFFFF',
  'ic-link-color': '#64A6DA',
  'ic-brand-button--primary-bgd': '#2B7ABC',
  'ic-brand-button--primary-text': '#FFFFFF',
  'ic-brand-button--secondary-bgd': '#4A5B68',
  'ic-brand-button--secondary-text': '#FFFFFF',
}

export const darkHighContrastBrandVariables: Record<string, string> = {
  ...darkBrandVariables,
  'ic-brand-primary': '#7DB8E8',
  'ic-link-color': '#7DB8E8',
  'ic-brand-button--primary-bgd': '#0A5A9E',
  'ic-brand-button--secondary-bgd': '#2E3E4E',
}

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
 * spacing and the rest are kept.
 */
export function applyDarkColorScheme(
  theme: ThemeOrOverride,
  highContrast: boolean,
): ThemeOrOverride {
  const contrasts = highContrast ? darkHighContrastContrasts : darkContrasts
  const brand = highContrast ? darkHighContrastBrandVariables : darkBrandVariables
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
