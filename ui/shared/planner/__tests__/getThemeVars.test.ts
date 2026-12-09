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
import {darkContrasts, darkHighContrastContrasts} from '@canvas/react/darkTheme'

// getThemeVars remembers its result, so load a fresh copy for each page setup.
async function loadThemeVars() {
  vi.resetModules()
  const {getThemeVars} = await import('../getThemeVars')
  return getThemeVars().variables as {colors: {contrasts: Record<string, string>}}
}

describe('getThemeVars', () => {
  afterEach(() => {
    fakeENV.teardown()
  })

  it('uses the light palette on light pages', async () => {
    fakeENV.setup({color_scheme: 'light'})
    const variables = await loadThemeVars()
    expect(variables.colors.contrasts.white1010).toBe(canvas.colors.contrasts.white1010)
  })

  it('uses the dark palette on dark pages', async () => {
    fakeENV.setup({color_scheme: 'dark'})
    const variables = await loadThemeVars()
    expect(variables.colors.contrasts.white1010).toBe(darkContrasts.white1010)
  })

  it('uses the high contrast dark palette for high contrast users', async () => {
    fakeENV.setup({color_scheme: 'dark', use_high_contrast: true})
    const variables = await loadThemeVars()
    expect(variables.colors.contrasts.white1010).toBe(darkHighContrastContrasts.white1010)
  })
})
