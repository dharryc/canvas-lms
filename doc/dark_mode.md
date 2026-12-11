# Dark mode for Canvas (web)

Status: in progress; phases 1 and 2 of the build order are implemented. Web
only; the mobile apps are out of scope.

## Summary

Users can switch Canvas to a dark color scheme, but only at schools that have
built and applied a dark theme. Canvas fixes the dark backgrounds, text and
other base colors; schools choose accent colors, which must pass a contrast
check before the theme can be applied.

Once a school has dark mode, content can't be published unless it passes
contrast checks in both light and dark. Content that existed before, or hasn't
been checked yet, is shown in light mode, which is what it was designed for.
Readers can also switch any piece of custom content back to light.

## Principles

1. **Dark mode is opt-in at every level.** It exists only where a school has
   designed a dark theme, and a user sees it only after turning it on.
2. **Canvas owns the base colors.** Backgrounds, body text, borders and form
   fields are fixed. Schools choose accents.
3. **Content is shown dark only after it passes a check.** Failing or unchecked
   content is shown in light mode.
4. **Canvas never recolors content.** It shows an author's colors as checked or
   falls back to light. Authors can apply fixes; Canvas doesn't apply them
   silently.

## Terms

| Term | Meaning |
|---|---|
| Palette | One of four color sets: light, dark, light high contrast, dark high contrast. |
| Base colors | Colors Canvas fixes in each palette: page and card backgrounds, body and muted text, borders, form fields. |
| Accent colors | Colors a school's theme sets: primary, links, buttons, global navigation, logos. |
| Content | Rich content (HTML from the rich content editor or the API) that other users can see once it is published or saved. |
| Publish | Any action that makes content visible to other users, or changes content that is already visible. For content without a draft state, such as a discussion reply or the syllabus, saving is publishing. |
| Light island | A content area rendered with the light palette inside a dark page. |

## Decisions

| Topic | Decision |
|---|---|
| Availability | Dark mode exists only where a school has applied a dark theme. |
| Sub-accounts | A sub-account with its own light theme needs its own dark theme; until it has one, it has no dark mode. A sub-account that inherits its light theme also inherits the dark one. |
| Theme changes | When the dark theme or Canvas's base colors change, the theme is re-checked. If it passes, dark mode stays on and admins are notified. If it fails, dark mode is turned off for that account until the theme is fixed. |
| Contrast standard | WCAG 2.2 AA for the light and dark palettes; AAA for the high contrast palettes. |
| New and edited content | Must pass the light and dark checks before it can be published. |
| Existing content | Scanned when dark mode is turned on. Content that fails, or hasn't been scanned yet, is shown in light mode. |
| Users | Dark mode is off until a user turns it on. |
| High contrast | Supported in both light and dark. |
| "Use light mode" switch | Shown on content that sets its own colors or contains images. It turns only that content light and is remembered per user and per content item. |
| Images in content | Shown on a white background in the dark palettes. |
| Mobile apps | Out of scope. |

### Proposed, to confirm

- **High contrast at publish time.** Publishing is gated on AA in light and
  dark. The AAA dark high contrast check also runs but doesn't block; content
  that fails it is shown in light high contrast. Blocking at AAA (7:1) would
  rule out most custom colors.
- **Student content.** Discussion replies and other student content shared with
  classmates are checked like staff content. Assignment submissions aren't
  blocked, since blocking near a deadline would harm students; failing
  submissions are shown in light.
- **Imports, course copies and Blueprint syncs** aren't blocked, because no
  author is present to fix them. Their content is checked afterwards, like
  existing content.
- **Login and registration pages stay light.** The user's preference isn't
  known before they log in.
- **The global navigation background stays editable** in the dark theme. It is
  a brand surface, not a page background.

## User experience

### School admins: building a dark theme

- The theme editor (`ui/shared/theme-editor`, `app/controllers/brand_configs_controller.rb`)
  gets a Light / Dark switch. The Dark side shows only the variables a school
  can set in dark, previewed on the dark base colors.
- Each color shows its contrast results as it changes. **Apply** is disabled
  until every pair passes AA, and the server checks again on apply.
- A new dark theme starts from Canvas's default dark accents. A "Copy from
  light theme" action copies the light values that pass.
- Applying the dark theme turns on dark mode for that account and starts the
  scan of existing content.
- The light theme's own contrast results are shown as information but don't
  block it, since the light theme is an existing design.

Variables in the dark theme, from `app/stylesheets/brandable_variables.json`:

| In the dark theme | Variables |
|---|---|
| Set by the school and checked | `ic-brand-primary`, `ic-link-color`, primary and secondary button background and text, all `global_navigation` colors |
| Set by the school (images) | `ic-brand-header-image`, `ic-brand-right-sidebar-logo`, so logos can have dark versions |
| Fixed by Canvas | `ic-brand-font-color-dark` and all base colors |
| Shared with the light theme | Favicons and tiles, watermark, custom messages, mobile variables |
| Not used | The `login` group, since login pages stay light |

**First version, built.** Admins of a root account with `dark_mode` open
Themes > Dark theme (`accounts/:id/dark_theme`, `DarkThemesController`). It
covers the six color variables above the navigation: primary color, link color
and the two buttons. The page shows live contrast results and a preview, and
Apply stays disabled until every check passes. The server runs the same checks
(`lib/dark_theme.rb`) before it saves. The pairs and the editable variables
are in `dark_palette.json` under `school_theme`, read by Ruby and by the editor
(`ui/shared/react/darkThemeCheck.ts`).

An applied theme is a `BrandConfig` whose id is stored in
`accounts.dark_brand_config_md5`. Its stylesheet,
`dark-variables-<digest>.css`, sets the school's variables under
`html[data-color-scheme="dark"]`, which beats the dark palette whatever the
load order, and the page links it after the light brand file. React gets the
same colors in `ENV.dark_brand_variables`. High contrast ignores it. Not done
yet: navigation colors, logos, sub-accounts, notifying a school when a base
color change breaks its theme, and requiring a passing theme before dark mode
is available.

The theme check covers every foreground and background pair the theme can
produce. Examples: links against page and card backgrounds; the primary color
used as text in course navigation; button text against button background;
navigation text and badges against the navigation background. Icons are checked
at 3:1 (WCAG 1.4.11). The list of pairs lives in code next to the variable
definitions, so a new variable comes with its checks.

**Custom CSS and JavaScript.** Schools' light CSS overrides often set
backgrounds and text colors, so the dark theme has its own CSS override,
loaded instead of the light one in dark mode. The light theme's JavaScript
override runs in both modes and can read
`document.documentElement.dataset.colorScheme`.

### Users

- A **Dark mode** setting next to **High Contrast UI** in user settings, off by
  default. It's shown when the user's institution has dark mode in at least one
  account.
- Canvas chooses the palette for each page:
  - **Dark** if the user turned dark mode on and the account supplying the
    page's light theme also has a dark theme. Otherwise **light**.
  - The high contrast version of either if the user has High Contrast UI on.
- Because themes are per account, a user can move between dark pages (their
  dashboard, say) and light ones (a course in a sub-account without a dark
  theme).
- Printing always uses light.

### Authors

This includes instructors, designers and students posting to discussions.

- The editor shows content in the author's current palette, with a toggle to
  preview the other.
- While they write, the editor lists contrast failures in light and dark,
  checked by the server. Each failure points to its element and offers fixes:
  choose a passing color, or remove custom colors from that element or the
  whole document.
- Pasting removes text colors that match the default (black and near-black) and
  white or transparent backgrounds. Word and Google Docs add these to every
  element, and without this almost all pasted content would fail in dark.
- Saving a draft is never blocked; failures appear as warnings. Publishing is
  blocked until the light and dark checks pass.
- Editing existing content that fails means fixing it before saving. The
  "remove custom colors" fix keeps that quick.
- Editors see a notice on content that dark mode users see in light, with a
  link to fix it.

### Readers

- Content that passed is shown dark.
- Content that failed or hasn't been checked is shown as a light island.
- On dark content with its own colors or images, a **Use light mode** switch
  turns that content light, and Canvas remembers the choice.
- Images in content have a white background. No padding is added, so layout
  matches light mode.
- Embedded tools and iframes (LTI tools, video, document previews) appear as
  their providers designed them.

## Content checks

### What is checked

Content types in the first version:

- Pages, in courses and groups
- Assignment descriptions
- Discussion topics, announcements and discussion replies
- Syllabus
- Classic Quizzes: description, questions and answers. New Quizzes is a
  separate tool and out of scope.
- Calendar event descriptions
- ePortfolio pages
- Global announcements (`AccountNotification`)

The rule for coverage: any field rendered through `user_content`
(`app/controllers/application_controller.rb`) or `api_user_content`
(`lib/api.rb`) and visible to other users. Use those call sites to find types
this list misses.

Not checked: assignment submissions (see Proposed), anything inside an iframe,
and text inside images.

### How a check works

The content sanitizer (`gems/canvas_sanitize`) strips `<style>` elements, so
content can set colors only through inline `style` attributes (`color`,
`background`, `background-color`, `background-image`, border colors) and
`<font color>`. That makes a server-side check precise enough to enforce.

For each palette and each run of text:

1. **Foreground:** the nearest `color` or `<font color>` on the element or an
   ancestor. Otherwise the palette's default for that element, such as body
   text, link or heading.
2. **Background:** the nearest background color on the element or an ancestor.
   Otherwise the palette's surface color. Semi-transparent colors are blended
   with what's behind them.
3. **Size:** inline `font-size` and `font-weight`, or the element's default.
   Large text is at least 24px, or 18.66px bold.
4. **Threshold:**

   | Palette | Normal text | Large text |
   |---|---|---|
   | Light, dark (AA) | 4.5:1 | 3:1 |
   | Light and dark high contrast (AAA) | 7:1 | 4.5:1 |

5. **Background images:** text over a `background-image` passes only if the
   same element also sets a background color that passes. Otherwise it fails
   as unverifiable.

Non-text contrast in content, such as table borders, isn't checked in the
first version.

Palette defaults include the school's theme colors (links, for example), so a
result is valid only for the theme versions it was checked against.

**Reuse the accessibility checker's rules.** The course accessibility checker
already has contrast rules
(`app/models/accessibility/rules/small_text_contrast_rule.rb`,
`large_text_contrast_rule.rb`, and `css_attributes_helper.rb` for parsing).
They check one element at a time and assume black text on white. Generalize
them into one palette-aware checker that resolves inherited colors, and use it
for both features so they never disagree.

**The server is the authority.** The editor calls a check endpoint for live
feedback instead of reimplementing the checker in JavaScript.

### When checks run

| Trigger | Palettes | Effect |
|---|---|---|
| Publish, from the UI, REST API or GraphQL | light, dark, dark high contrast | Blocked if light or dark fails |
| Draft save | all | Warnings only |
| Import, course copy, Blueprint sync | all, after saving | Not blocked; failing content shown light |
| Dark theme applied | all existing content in the account | Background job; failing or unscanned content shown light |
| Dark theme, light theme or base colors change | all content in affected accounts | Results refreshed; editors see notices for new failures |

- The publish check runs where users save (controllers, API endpoints and
  GraphQL mutations), not as a model validation, so internal saves such as
  imports aren't blocked.
- Delayed posting (scheduled announcements, unlock dates) is checked when the
  content is saved.
- The scan runs per course on a strand per root account, with current-term
  courses first. `Accessibility::Scannable` (`app/models/accessibility/scannable.rb`)
  shows the after-commit pattern to follow.

### Storing results

A new table, sketched:

```
content_color_checks
  root_account_id
  context_type, context_id        -- the content item
  content_digest                  -- hash of the checked HTML fields
  palette_version                 -- version of Canvas's base colors
  light_theme_md5, dark_theme_md5
  light_passed, dark_passed, dark_high_contrast_passed
  failures                        -- summary for editors (jsonb)
  checked_at
```

A result counts only if its digest, palette version and theme md5s match the
current ones. Anything else is treated as unchecked, so content changed by a
route that skipped the check is shown light. Pages that list many items, such
as a discussion with hundreds of replies, must preload results.

## Rendering

### Palettes in CSS

Use CSS custom properties, not new Sass variants:

- There are already eight variants (contrast × dyslexic font × right-to-left,
  `config/brandable_css.yml`). Dark as another variant makes sixteen and
  doubles the CSS build.
- A variant applies to a whole page. Light islands need the light palette
  inside a dark page, which custom properties allow by redefining values on an
  element.

Design:

- Semantic properties live in `app/stylesheets/base/_color_scheme.scss`.
  - **One definition of the dark palette.** `app/stylesheets/dark_palette.json`
    holds the base colors, the InstUI shades and the default dark accents, for
    dark and dark high contrast. `script/generate_dark_palette.cjs` writes
    `base/_dark_palette.scss` from it; `ui/shared/react/darkTheme.ts` reads it
    directly. A value like `"@surface"` means "the same color as the base color
    surface". Edit the JSON, run the script, and commit both; a test fails if
    the generated file is stale. The JSON is also what a contrast checker (in
    Ruby or JavaScript) should read, so the colors that are checked are the
    colors that are drawn.
  - Six are in both palettes: `--ic-color-surface`,
    `--ic-color-surface-secondary`, `--ic-color-text`, `--ic-color-text-strong`,
    `--ic-color-text-muted` and `--ic-color-border`.
    `:root, [data-color-scheme="light"]` holds the light values and
    `[data-color-scheme="dark"]` the dark ones.
  - The rest exist only in dark: body text (`--ic-color-text-body`), hint text,
    strong borders, dividers, hover, selected, panel and disabled surfaces,
    the primary fill, button colors, status text and tints, the dialog
    backdrop (`--ic-color-overlay`), `--ic-dialog-border`,
    `--ic-black-icon-filter` (turns black image icons white) and
    `--ic-text-shadow-light`. Rules read them with the light color they always
    had as the fallback, for example `var(--ic-color-text-hint, #777)`. Light
    pages render exactly as before, even where several slightly different
    grays fill one role, and the fallback also covers pages without the
    `common` bundle.
  - High contrast: the dark palette branches on `$use_high_contrast`; the
    light one uses Sass variables that already do. No new variants.
  - The dark block sits inside `@media screen`, so printing is always light.
  - The partial is imported by each bundle that uses the properties
    (`common`, `user_masquerade`, `mobile_auth` and the editor's
    `what_gets_loaded_inside_the_tinymce_editor`). It isn't imported from
    `_variables.scss`, because every bundle imports that and would repeat the
    block.
- Sass helpers in `_variables.scss` wrap the properties with their light
  fallbacks: `$ic-color-surface`, `$ic-color-surface-secondary`,
  `$ic-color-text-strong` and `$ic-color-surface-panel`.
- Existing Sass color variables point at the properties wherever no color
  function uses them: borders, list hover and selection, the
  `$ic-bg-light-*` tints and their text, the high contrast text colors, and
  the bootstrap form and jQuery UI widget colors. `darken()` and `lighten()`
  can't take `var()`, so call sites that use them get the plain color.
- High contrast text colors are fixed in light, so a school's brand colors
  can't lower contrast. They read the palette first
  (`var(--ic-color-text-strong, #273540)`), so dark replaces them.
- The dark palette also overrides brand variables with Canvas's default dark
  accents: text colors, link colors, `--ic-brand-primary` and its derived
  shades, and button backgrounds. `--ic-brand-primary` is used both as text
  and as a fill under white text (23 rules each), and one dark color can't
  pass both ways. In dark it is the text color, and fills read
  `var(--ic-color-fill-primary, var(--ic-brand-primary))`.
- Some InstUI elements reset every property with `all: initial`, including
  `color-scheme`; FormFieldLayout's fieldset then has no color, and Firefox
  makes it black. Two rules at the end of the partial handle that.
- `<html>` gets `data-color-scheme="light"` or `"dark"`, and the matching CSS
  `color-scheme` so native form controls and scrollbars follow.
- Brand variables: `all_brand_variable_values_as_css` (`lib/brandable_css.rb`)
  writes everything under `:root`. Write the light theme under
  `:root, [data-color-scheme="light"]` and the dark theme under
  `[data-color-scheme="dark"]`, loaded after it. A light island then gets the
  light brand colors, such as the light link color.
- Add a stylelint rule (`.stylelintrc`) against new color literals in
  `app/stylesheets`, so converted code doesn't regress. `yarn lint:style`
  currently fails before checking anything, because `.stylelintrc` uses rules
  newer than the installed stylelint 10, so that needs fixing first.

### Content

- **Server-rendered pages:** the `user_content` helper wraps content in a light
  island when it isn't approved for the page's palette or the user switched it
  to light. The island sets `data-color-scheme="light"` and the light surface
  as its background.
- **API and GraphQL:** return the result as a field next to the HTML rather
  than wrapping the HTML, because API HTML is also loaded back into the editor.
  React pages, such as discussions, render the island.
- **Images:** `[data-color-scheme="dark"] .user_content img` gets a white
  background. It's limited to user content so interface icons and logos are
  unaffected. This also fixes LaTeX equation images, which are black on
  transparent.

### InstUI (React)

- InstUI 11.6 has no dark Canvas theme (`career-dark` is a different design),
  so `ui/shared/react/darkTheme.ts` makes one. It gives every
  `colors.contrasts` shade a dark value with the same role, recomputes
  `colors.ui`, sets the dark brand keys, and overrides the two places where
  the canvas theme darkens a brand color (outline primary buttons and link
  hover). It also overrides `Mask`, the backdrop behind modals, which InstUI
  fixes at 75% white whatever the theme. Its colors come from `app/stylesheets/dark_palette.json`, the
  same file the stylesheets use (see below).
- `getStableTheme` in `ui/shared/react/index.tsx` applies it when
  `ENV.color_scheme` is `"dark"`, with the high contrast palette when
  `ENV.use_high_contrast` is on. The scheme is part of its cache key.
- Nested providers that pass `componentOverrides` merge with the dark theme.
  Ones that pass a whole theme, such as `canvas`, replace it, and React roots
  rendered without `@canvas/react` get InstUI's light default.
- Light islands need a nested provider with the light theme.
- About 30 files import `canvas` or `canvasHighContrast` from
  `@instructure/ui-themes` directly, and `.tsx`/`.jsx` files contain about 470
  hex color literals. Both bypass the provider and need converting page by
  page.
- Once the global mode ships, it replaces the widget dashboard's dark mode
  (`widget_dashboard_dark_mode`,
  `ui/features/widget_dashboard/react/theme/darkThemeColors.ts`). Migrate its
  saved preference to the new setting.

### Elsewhere

- **Rich content editor.** The editor iframe loads
  `what_gets_loaded_inside_the_tinymce_editor`. It needs the
  `data-color-scheme` attribute and the dark brand variables, the way it
  already gets a high contrast version (`url_for_high_contrast_tinymce_editor_css`
  in `application_controller.rb`). The editor's accessibility checker
  (`packages/canvas-rce/src/rce/plugins/tinymce-a11y-checker`) is a natural
  place for the failure list. The editor's toolbar and menus are still light
  until then.
- **Course colors** (`User#custom_colors`, used on dashboard cards and the
  calendar) are chosen by users. Adjust them for dark the way `apply_contrast`
  adjusts them for high contrast (`app/models/user.rb`).
- **LTI.** Add a `Canvas.user.prefersDarkMode` variable to match
  `Canvas.user.prefersHighContrast` (`lib/lti/variable_expander.rb`) so tools
  can follow the user's choice. Tools aren't checked.
- **Emails and notifications** stay light.

## Data model and settings

| Item | Purpose |
|---|---|
| `dark_mode` feature flag | Root account, hidden (on by default in development); gates all of this. In `config/feature_flags/dark_mode.yml` |
| `use_dark_mode` user setting | "Dark Mode UI", next to High Contrast UI. Shown only when the institution has `dark_mode` (`FeatureFlags::Hooks.use_dark_mode_visible_on_hook`). Read through `User#prefers_dark_mode?` |
| `ApplicationHelper#active_color_scheme` | Chooses the page's palette. Phase 3 adds the dark theme requirement here |
| `accounts.dark_brand_config_md5` | The applied dark theme, next to `brand_config_md5`. Dark themes are `BrandConfig` records too |
| `content_color_checks` | Check results |
| `UserPreferenceValue` | The per-content "Use light mode" choice, keyed by the content's asset string |
| `ENV.color_scheme` | `"light"` or `"dark"` for the front end, next to `ENV.use_high_contrast` |

## Build order

Each phase ships behind `dark_mode`. The flag stays off for every school until
phases 1–6 are complete and the pages students use most have been converted.

1. **Foundations.** Feature flag and user setting. `data-color-scheme` on
   `<html>` and `ENV.color_scheme`. Semantic custom properties with light
   values only, so nothing changes visually. Print forces light.
2. **App shell in dark,** with Canvas's default dark accents: layout, global
   and course navigation, breadcrumbs, right sidebar, typography, buttons and
   forms. InstUI dark theme. Dark high contrast palette.
3. **Dark themes.** Theme editor Light/Dark switch, `dark_brand_config_md5`,
   dark brand variable files, the theme check, sub-account availability, and
   re-checks when base colors change.
4. **Content checker.** Palette-aware rules built from the accessibility rules,
   the check endpoint and `content_color_checks`.
5. **Rendering content.** Light islands, white image backgrounds, the "Use
   light mode" switch and editor notices.
6. **Publishing and existing content.** The publish check for each content type
   (pages first), the editor's failure list and fixes, paste cleanup, the scan
   when dark mode is turned on, and the instructor list of content shown light.
7. **Remaining pages,** one at a time: dashboard, modules, assignments,
   discussions, gradebook, SpeedGrader and the rest. Then retire the widget
   dashboard's dark mode.

The first pull request is phase 1.

## Risks

- **Pasted content.** Word and Google Docs set `color: #000000` on every
  element, which fails in dark. Without paste cleanup and the "remove custom
  colors" fix, most content will be shown light and authors will hit the
  publish check constantly.
- **Size of the conversion.** About 1,200 color literals in `app/stylesheets`
  and 470 in React files, plus components that bypass the InstUI provider. An
  unconverted page looks broken in dark.
- **Schools' custom CSS.** Light overrides don't apply in dark. Schools that
  rely on them must write a dark override.
- **Switching between palettes** as users move between accounts with and
  without dark themes.
- **Scan load.** Scanning every course at a large institution; spread it with
  strands and do current terms first.

## Open questions

1. Where instructors see content that dark mode users see in light: as a new
   issue type in the course accessibility checker (`ui/features/accessibility`,
   behind `accessibility_automatic_scanning`), or on its own page.
2. Whether users at schools without a dark theme see the Dark mode setting
   disabled with an explanation, or don't see it at all.
