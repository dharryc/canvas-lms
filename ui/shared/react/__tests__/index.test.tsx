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

import fakeENV from '@canvas/test-utils/fakeENV'
import {canvas} from '@instructure/ui-themes'
import {getActiveCanvasTheme} from '../index'
import {darkContrasts, darkHighContrastContrasts} from '../darkTheme'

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

describe('getActiveCanvasTheme', () => {
  afterEach(() => {
    fakeENV.teardown()
  })

  it('uses the light palette by default', () => {
    fakeENV.setup({color_scheme: 'light'})
    const theme = getActiveCanvasTheme() as TestTheme
    expect(theme.colors.contrasts.white1010).toBe(canvas.colors.contrasts.white1010)
  })

  it('uses the dark palette when the page is dark', () => {
    fakeENV.setup({color_scheme: 'dark'})
    const theme = getActiveCanvasTheme() as TestTheme
    expect(theme.colors.contrasts.white1010).toBe(darkContrasts.white1010)
  })

  it('uses the high contrast dark palette for high contrast users', () => {
    fakeENV.setup({color_scheme: 'dark', use_high_contrast: true})
    const theme = getActiveCanvasTheme() as TestTheme
    expect(theme.colors.contrasts.white1010).toBe(darkHighContrastContrasts.white1010)
  })

  it('switches back when the page returns to light', () => {
    fakeENV.setup({color_scheme: 'dark'})
    getActiveCanvasTheme()
    fakeENV.setup({color_scheme: 'light'})
    const theme = getActiveCanvasTheme() as TestTheme
    expect(theme.colors.contrasts.white1010).toBe(canvas.colors.contrasts.white1010)
  })
})
