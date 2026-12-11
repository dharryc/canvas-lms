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

import {checkDarkTheme, darkThemeDefaults, darkThemeVariables} from '../darkThemeCheck'

describe('checkDarkTheme', () => {
  it("passes with Canvas's default dark colors", () => {
    const {passed, results} = checkDarkTheme({})
    expect(results.filter(r => !r.passed)).toEqual([])
    expect(passed).toBe(true)
  })

  it('has a default for every variable a school can set', () => {
    for (const name of darkThemeVariables) expect(darkThemeDefaults[name]).toMatch(/^#/)
  })

  it('fails a link that is too dark for the page', () => {
    const {passed, results} = checkDarkTheme({'ic-link-color': '#222222'})
    expect(passed).toBe(false)
    expect(results.filter(r => !r.passed).map(r => r.id)).toEqual([
      'link-surface',
      'link-surface-secondary',
    ])
  })

  it('fails button text that does not read on its button', () => {
    const {results} = checkDarkTheme({'ic-brand-button--primary-text': '#2B7ABC'})
    expect(results.find(r => r.id === 'button-primary-text')?.passed).toBe(false)
  })
})
