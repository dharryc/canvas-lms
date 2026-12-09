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

import {canvas} from '@instructure/ui-themes'
import {contrast} from '@instructure/ui-color-utils'
import {
  applyDarkColorScheme,
  darkBrandVariables,
  darkContrasts,
  darkHighContrastBrandVariables,
  darkHighContrastContrasts,
  readableOnDark,
} from '../darkTheme'

// The parts of a theme these tests read.
type TestTheme = {
  [key: string]: unknown
  colors: {
    contrasts: Record<string, string>
    ui: Record<string, string>
    primitives: unknown
  }
  componentOverrides: Record<string, Record<string, unknown>>
}

describe('applyDarkColorScheme', () => {
  it('replaces every contrast shade with its dark value', () => {
    const theme = applyDarkColorScheme(canvas, false) as TestTheme
    expect(theme.colors.contrasts).toEqual(darkContrasts)
    expect(Object.keys(darkContrasts).sort()).toEqual(Object.keys(canvas.colors.contrasts).sort())
  })

  it('derives the ui colors from the dark shades', () => {
    const theme = applyDarkColorScheme(canvas, false) as TestTheme
    expect(theme.colors.ui.surfacePagePrimary).toBe(darkContrasts.white1010)
    expect(theme.colors.ui.textBody).toBe(darkContrasts.grey125125)
    expect(Object.keys(theme.colors.ui).sort()).toEqual(Object.keys(canvas.colors.ui).sort())
  })

  it('keeps the rest of the theme', () => {
    const theme = applyDarkColorScheme(canvas, false) as TestTheme
    expect(theme.key).toBe(canvas.key)
    expect(theme.typography).toBe(canvas.typography)
    expect(theme.colors.primitives).toBe(canvas.colors.primitives)
  })

  it('uses the high contrast palette and accents when asked', () => {
    const theme = applyDarkColorScheme(canvas, true) as TestTheme
    expect(theme.colors.contrasts).toEqual(darkHighContrastContrasts)
    expect(theme['ic-brand-button--primary-bgd']).toBe(
      darkHighContrastBrandVariables['ic-brand-button--primary-bgd'],
    )
  })

  it("replaces the school's light accents with the dark ones", () => {
    const schoolTheme = {...canvas, 'ic-brand-primary': '#123456', 'ic-link-color': '#123456'}
    const theme = applyDarkColorScheme(schoolTheme, false) as TestTheme
    expect(theme['ic-brand-primary']).toBe(darkBrandVariables['ic-brand-primary'])
    expect(theme['ic-link-color']).toBe(darkBrandVariables['ic-link-color'])
  })

  it('gives outline primary buttons and link hovers readable colors', () => {
    const theme = applyDarkColorScheme(canvas, false) as TestTheme
    expect(theme.componentOverrides.BaseButton.primaryGhostColor).toBe(
      darkBrandVariables['ic-link-color'],
    )
    expect(theme.componentOverrides.Link.hoverColor).toBe(darkContrasts.blue5782)
  })

  it('dims the page behind modals instead of washing it out', () => {
    expect((applyDarkColorScheme(canvas, false) as TestTheme).componentOverrides.Mask).toEqual({
      background: darkContrasts.grey100100op75,
    })
    expect((applyDarkColorScheme(canvas, true) as TestTheme).componentOverrides.Mask).toEqual({
      background: darkHighContrastContrasts.grey100100op75,
    })
  })

  it('keeps component overrides the theme already has', () => {
    const themed = {...canvas, componentOverrides: {BaseButton: {borderRadius: '2rem'}, Tag: {}}}
    const theme = applyDarkColorScheme(themed, false) as TestTheme
    expect(theme.componentOverrides.BaseButton.borderRadius).toBe('2rem')
    expect(theme.componentOverrides.Tag).toEqual({})
  })
})

describe('readableOnDark', () => {
  const ratio = (a: string, b: string) => contrast(a, b)

  it('lightens a dark color until it passes on the dark page', () => {
    const color = readableOnDark('#2D3B45', false)
    expect(ratio(color, darkContrasts.white1010)).toBeGreaterThanOrEqual(4.5)
  })

  it('needs 7:1 in high contrast', () => {
    const color = readableOnDark('#2D3B45', true)
    expect(ratio(color, darkHighContrastContrasts.white1010)).toBeGreaterThanOrEqual(7)
  })

  it('leaves colors that already pass alone', () => {
    expect(readableOnDark('#FFD700', false)).toBe('#FFD700')
  })
})
