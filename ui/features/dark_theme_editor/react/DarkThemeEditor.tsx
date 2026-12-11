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

import {useScope as createI18nScope} from '@canvas/i18n'
import React, {useMemo, useState} from 'react'
import doFetchApi from '@canvas/do-fetch-api-effect'
import {Alert} from '@instructure/ui-alerts'
import {Button} from '@instructure/ui-buttons'
import {Flex} from '@instructure/ui-flex'
import {Heading} from '@instructure/ui-heading'
import {Link} from '@instructure/ui-link'
import {Text} from '@instructure/ui-text'
import {View} from '@instructure/ui-view'
import {checkDarkTheme, type CheckResult} from '@canvas/react/darkThemeCheck'
import {darkContrasts} from '@canvas/react/darkTheme'

const I18n = createI18nScope('dark_theme_editor')

export type EditorVariable = {name: string; label: string; default: string}

export type DarkThemeEditorProps = {
  accountId: string
  themesUrl: string
  applied: boolean
  values: Record<string, string>
  variables: EditorVariable[]
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

function normalize(hex: string): string {
  const digits = hex.replace('#', '').toUpperCase()
  return `#${digits.length === 3 ? [...digits].map(c => c + c).join('') : digits}`
}

export default function DarkThemeEditor({
  accountId,
  themesUrl,
  applied: initiallyApplied,
  values: initialValues,
  variables,
}: DarkThemeEditorProps) {
  const [values, setValues] = useState<Record<string, string>>(initialValues)
  const [applied, setApplied] = useState(initiallyApplied)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{type: 'success' | 'error'; text: string} | null>(null)

  // What is drawn: the school's color where it set one, otherwise Canvas's.
  const shown = (name: string) => values[name] ?? variables.find(v => v.name === name)?.default ?? ''
  const invalid = variables.filter(v => values[v.name] !== undefined && !HEX.test(values[v.name]))
  const school = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(values)
          .filter(([, value]) => HEX.test(value))
          .map(([name, value]) => [name, normalize(value)]),
      ),
    [values],
  )
  const {passed, results} = useMemo(() => checkDarkTheme(school), [school])
  const canApply = passed && invalid.length === 0 && !saving
  const url = `/accounts/${accountId}/dark_theme`

  const setColor = (name: string, value: string) => {
    setMessage(null)
    setValues(current => ({...current, [name]: value}))
  }
  const resetColor = (name: string) => {
    setMessage(null)
    setValues(current => {
      const {[name]: _removed, ...rest} = current
      return rest
    })
  }

  const send = async (method: 'PUT' | 'DELETE') => {
    setSaving(true)
    setMessage(null)
    try {
      await doFetchApi({
        path: url,
        method,
        headers: {'Content-Type': 'application/json'},
        body: method === 'PUT' ? JSON.stringify({variables: school}) : undefined,
      })
      setApplied(method === 'PUT' && Object.keys(school).length > 0)
      if (method === 'DELETE') setValues({})
      setMessage({
        type: 'success',
        text:
          method === 'PUT'
            ? I18n.t('Your dark theme is applied. Reload a page in dark mode to see it.')
            : I18n.t("The dark theme was removed. Dark mode uses Canvas's default colors."),
      })
    } catch {
      setMessage({
        type: 'error',
        text: I18n.t('The dark theme was not applied. Some colors failed the contrast check.'),
      })
    } finally {
      setSaving(false)
    }
  }

  const surface = darkContrasts.white1010
  const panel = darkContrasts.grey1111
  const text = darkContrasts.grey125125

  return (
    <View as="div" padding="medium">
      <Heading level="h1" margin="0 0 small">
        {I18n.t('Dark theme')}
      </Heading>
      <Text as="p">
        {I18n.t(
          'Choose the colors Canvas uses for your institution in dark mode. Canvas fixes the dark backgrounds and text. You choose links, buttons and the primary color, and each choice has to be readable on those backgrounds. The theme can only be applied when every check passes.',
        )}{' '}
        <Link href={themesUrl}>{I18n.t('Back to themes')}</Link>
      </Text>

      {message && (
        <Alert variant={message.type} margin="small 0">
          {message.text}
        </Alert>
      )}

      <Flex alignItems="start" gap="large" wrap="wrap" margin="medium 0 0">
        <Flex.Item shouldGrow shouldShrink size="24rem">
          <Heading level="h2" margin="0 0 small">
            {I18n.t('Colors')}
          </Heading>
          {variables.map(variable => {
            const set = values[variable.name] !== undefined
            const bad = set && !HEX.test(values[variable.name])
            return (
              <View as="div" key={variable.name} margin="0 0 small">
                <label htmlFor={`dark-${variable.name}`}>
                  <Text weight="bold">{variable.label}</Text>
                </label>
                <Flex gap="small" margin="xx-small 0 0">
                  {/* Canvas's global input styles flatten a native color input, so the
                      swatch is drawn here and the real input sits invisibly on top. */}
                  <span
                    style={{
                      position: 'relative',
                      display: 'inline-block',
                      width: '3rem',
                      height: '2.25rem',
                      background: HEX.test(shown(variable.name)) ? normalize(shown(variable.name)) : 'transparent',
                      border: `2px solid ${darkContrasts.grey5782}`,
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}
                  >
                    <input
                      type="color"
                      aria-label={I18n.t('%{label} color picker', {label: variable.label})}
                      value={HEX.test(shown(variable.name)) ? normalize(shown(variable.name)) : '#000000'}
                      onChange={e => setColor(variable.name, e.target.value.toUpperCase())}
                      style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', padding: 0, border: 0}}
                    />
                  </span>
                  <input
                    id={`dark-${variable.name}`}
                    type="text"
                    value={shown(variable.name)}
                    aria-invalid={bad}
                    onChange={e => setColor(variable.name, e.target.value)}
                    style={{width: '8rem'}}
                  />
                  <Button size="small" interaction={set ? 'enabled' : 'disabled'} onClick={() => resetColor(variable.name)}>
                    {I18n.t('Use default')}
                  </Button>
                </Flex>
                {bad && (
                  <Text color="danger" size="small">
                    {I18n.t('Enter a hex color such as #1A2B3C')}
                  </Text>
                )}
              </View>
            )
          })}
        </Flex.Item>

        <Flex.Item shouldGrow shouldShrink size="24rem">
          <Heading level="h2" margin="0 0 small">
            {I18n.t('Preview')}
          </Heading>
          <div style={{background: surface, color: text, padding: '1rem', borderRadius: 4}} data-testid="dark-theme-preview">
            <p style={{margin: '0 0 0.75rem'}}>
              {I18n.t('Body text with a')} <a href="#preview" style={{color: shown('ic-link-color')}} onClick={e => e.preventDefault()}>{I18n.t('link')}</a>
              {I18n.t(', and')} <span style={{color: shown('ic-brand-primary')}}>{I18n.t('primary color text')}</span>.
            </p>
            <div style={{background: panel, padding: '0.75rem', marginBottom: '0.75rem'}}>
              {I18n.t('A panel or card')}{' '}
              <a href="#preview" style={{color: shown('ic-link-color')}} onClick={e => e.preventDefault()}>{I18n.t('with a link')}</a>
            </div>
            <button type="button" style={{background: shown('ic-brand-button--primary-bgd'), color: shown('ic-brand-button--primary-text'), border: 0, padding: '0.5rem 1rem', marginRight: '0.5rem'}}>
              {I18n.t('Primary')}
            </button>
            <button type="button" style={{background: shown('ic-brand-button--secondary-bgd'), color: shown('ic-brand-button--secondary-text'), border: 0, padding: '0.5rem 1rem'}}>
              {I18n.t('Secondary')}
            </button>
            <div style={{marginTop: '0.75rem', padding: '0.5rem', background: shown('ic-brand-button--primary-bgd'), color: '#FFFFFF'}}>
              {I18n.t('Selected item (white text on the primary color)')}
            </div>
          </div>
        </Flex.Item>
      </Flex>

      <Heading level="h2" margin="large 0 small">
        {I18n.t('Contrast checks')}
      </Heading>
      <Alert variant={passed ? 'success' : 'warning'} margin="0 0 small">
        {passed
          ? I18n.t('Every check passes. This theme can be applied.')
          : I18n.t(
              "These colors don't work on Canvas's dark backgrounds. Change the colors marked below, or turn dark mode off for your institution.",
            )}
      </Alert>
      <ul style={{listStyle: 'none', padding: 0, margin: 0}} data-testid="dark-theme-checks">
        {results.map((result: CheckResult) => (
          <li key={result.id} style={{display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.25rem 0'}}>
            <span
              aria-hidden="true"
              style={{background: result.background, color: result.foreground, padding: '0.1rem 0.5rem', border: `1px solid ${darkContrasts.grey2424}`}}
            >
              Aa
            </span>
            <Text color={result.passed ? 'success' : 'danger'} weight="bold">
              {result.passed ? I18n.t('Pass') : I18n.t('Fail')}
            </Text>
            <Text>
              {result.label}: {result.ratio}:1 ({I18n.t('needs %{min}:1', {min: result.min})})
            </Text>
          </li>
        ))}
      </ul>

      <Flex gap="small" margin="large 0 0">
        <Button color="primary" interaction={canApply ? 'enabled' : 'disabled'} onClick={() => send('PUT')}>
          {I18n.t('Apply dark theme')}
        </Button>
        <Button interaction={applied && !saving ? 'enabled' : 'disabled'} onClick={() => send('DELETE')}>
          {I18n.t("Go back to Canvas's default dark colors")}
        </Button>
      </Flex>
    </View>
  )
}
