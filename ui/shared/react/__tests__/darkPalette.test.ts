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

import {readFileSync} from 'fs'
import {contrast} from '@instructure/ui-color-utils'
import palette from '../../../../app/stylesheets/dark_palette.json'
import {
  darkBrandVariables,
  darkContrasts,
  darkHighContrastBrandVariables,
  darkHighContrastContrasts,
} from '../darkTheme'
import {generateScss, SCSS_PATH} from '../../../../script/generate_dark_palette.cjs'

type PaletteJson = {colors: Record<string, string>; instui: Record<string, string>; brand: Record<string, string>}
const palettes = palette.palettes as Record<string, PaletteJson>

describe('dark_palette.json', () => {
  it('generates the committed _dark_palette.scss', () => {
    const committed = readFileSync(SCSS_PATH, 'utf8').replace(/\r\n/g, '\n')
    // If this fails: node script/generate_dark_palette.cjs
    expect(committed).toBe(generateScss(palette))
  })

  it('has the same base colors in both palettes', () => {
    expect(Object.keys(palettes.dark_high_contrast.colors).sort()).toEqual(
      Object.keys(palettes.dark.colors).sort(),
    )
  })

  it('only refers to base colors that exist', () => {
    for (const [name, p] of Object.entries(palettes)) {
      for (const values of [p.instui, p.brand]) {
        for (const [key, value] of Object.entries(values)) {
          if (value.startsWith('@')) {
            expect(p.colors[value.slice(1)], `${name}.${key} -> ${value}`).toBeDefined()
          }
        }
      }
    }
  })

  it('resolves references into the InstUI and brand values', () => {
    expect(darkContrasts.white1010).toBe(palettes.dark.colors.surface)
    expect(darkHighContrastContrasts.white1010).toBe(palettes.dark_high_contrast.colors.surface)
    expect(darkBrandVariables['ic-link-color']).toBe(palettes.dark.colors.link)
    expect(darkHighContrastBrandVariables['ic-link-color']).toBe(
      palettes.dark_high_contrast.colors.link,
    )
  })
})

// The palette is Canvas's promise to schools: text is readable on the page
// and on the secondary surface, AA in dark and AAA in dark high contrast.
describe('dark palette contrast', () => {
  const cases: [string, number][] = [
    ['dark', 4.5],
    ['dark_high_contrast', 7],
  ]
  const textColors = ['text', 'text-muted', 'text-hint', 'link', 'link-hover', 'text-success', 'text-danger', 'text-alert']
  const surfaces = ['surface', 'surface-secondary']

  it.each(cases)('%s: text and accents are readable on both surfaces', (name, minimum) => {
    const {colors} = palettes[name]
    for (const text of textColors) {
      for (const surface of surfaces) {
        const ratio = contrast(colors[text], colors[surface])
        expect(ratio, `${text} on ${surface} in ${name}`).toBeGreaterThanOrEqual(minimum)
      }
    }
  })

  it.each(cases)('%s: white text is readable on the button fills', (name, minimum) => {
    const {colors} = palettes[name]
    for (const fill of ['button-primary', 'button-secondary', 'button']) {
      expect(contrast(colors.text, colors[fill]), `${fill} in ${name}`).toBeGreaterThanOrEqual(minimum)
    }
  })
})
