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

// The contrast check for a school's dark theme. It reads the same pairs as
// lib/dark_theme.rb (app/stylesheets/dark_palette.json, "school_theme"), so what
// the editor shows is what the server enforces when the theme is applied.

import {contrast} from '@instructure/ui-color-utils'
import darkPaletteJson from '../../../app/stylesheets/dark_palette.json'

type Check = {id: string; label: string; foreground: string; background: string; min: number}
type SchoolTheme = {variables: string[]; checks: Check[]}

const schoolTheme = darkPaletteJson.school_theme as SchoolTheme
const darkColors = darkPaletteJson.palettes.dark.colors as Record<string, string>
const darkBrand = darkPaletteJson.palettes.dark.brand as Record<string, string>

export type CheckResult = {
  id: string
  label: string
  foreground: string
  background: string
  min: number
  ratio: number
  passed: boolean
}

function fixed(value: string): string {
  if (!value.startsWith('@')) return value
  const color = darkColors[value.slice(1)]
  if (color === undefined) throw new Error(`dark_palette.json: no color named ${value}`)
  return color
}

/** The variables a school can set in dark. */
export const darkThemeVariables: string[] = schoolTheme.variables

/** What each variable is in dark when the school sets nothing. */
export const darkThemeDefaults: Record<string, string> = Object.fromEntries(
  schoolTheme.variables.map(name => [name, fixed(darkBrand[name])]),
)

/** Runs every check. Variables the school didn't set use Canvas's defaults. */
export function checkDarkTheme(school: Record<string, string>): {
  passed: boolean
  results: CheckResult[]
} {
  const values = {...darkThemeDefaults, ...school}
  const colorFor = (reference: string) =>
    reference.startsWith('@') || reference.startsWith('#') ? fixed(reference) : values[reference]
  const results = schoolTheme.checks.map(check => {
    const foreground = colorFor(check.foreground)
    const background = colorFor(check.background)
    const ratio = Math.round(contrast(foreground, background) * 100) / 100
    return {...check, foreground, background, ratio, passed: ratio >= check.min}
  })
  return {passed: results.every(r => r.passed), results}
}
