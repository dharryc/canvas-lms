# frozen_string_literal: true

#
# Copyright (C) 2026 - present Instructure, Inc.
#
# This file is part of Canvas.
#
# Canvas is free software: you can redistribute it and/or modify it under
# the terms of the GNU Affero General Public License as published by the Free
# Software Foundation, version 3 of the License.
#
# Canvas is distributed in the hope that it will be useful, but WITHOUT ANY
# WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR
# A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
# details.
#
# You should have received a copy of the GNU Affero General Public License along
# with this program. If not, see <http://www.gnu.org/licenses/>.

# A school's dark theme: which colors it can set, and the contrast check that
# decides whether the theme can be applied. Everything here is read from
# app/stylesheets/dark_palette.json, the same file the stylesheets and the
# dark theme editor use. See doc/dark_mode.md.
module DarkTheme
  PALETTE_PATH = Rails.root.join("app/stylesheets/dark_palette.json")
  HEX_COLOR = /\A#(\h{3}|\h{6})\z/

  class << self
    def palette
      @palette ||= JSON.parse(File.read(PALETTE_PATH)).freeze
    end

    # The names of the brand variables a school can set in its dark theme.
    def variables
      palette.dig("school_theme", "variables")
    end

    # Canvas's fixed dark colors, by role name: { "surface" => "#0B0F14", ... }
    def fixed_colors
      palette.dig("palettes", "dark", "colors")
    end

    # What each variable is in dark when the school sets nothing.
    def defaults
      brand = palette.dig("palettes", "dark", "brand")
      variables.index_with { |name| resolve(brand[name]) }
    end

    # Keeps only the variables a school can set. Returns [clean, errors].
    def sanitize(raw)
      raw = (raw.respond_to?(:to_unsafe_h) ? raw.to_unsafe_h : raw.to_h).stringify_keys
      clean = {}
      errors = []
      raw.each do |name, value|
        value = value.to_s.strip
        next if value.empty?

        if variables.exclude?(name)
          errors << "#{name} is not a color a dark theme can set"
        elsif !HEX_COLOR.match?(value)
          errors << "#{name} must be a hex color such as #1A2B3C"
        else
          clean[name] = normalize_hex(value)
        end
      end
      [clean, errors]
    end

    # Runs every check against the school's colors, with Canvas's defaults for
    # the ones it didn't set. Returns { passed:, results: [...] }.
    def check(school_variables)
      values = defaults.merge(school_variables.slice(*variables))
      results = palette.dig("school_theme", "checks").map do |check|
        foreground = color_for(check["foreground"], values)
        background = color_for(check["background"], values)
        ratio = contrast_ratio(foreground, background)
        {
          id: check["id"],
          label: check["label"],
          foreground:,
          background:,
          min: check["min"],
          ratio: ratio.round(2),
          passed: ratio >= check["min"]
        }
      end
      { passed: results.all? { |r| r[:passed] }, results: }
    end

    def contrast_ratio(color_a, color_b)
      light, dark = [luminance(color_a), luminance(color_b)].sort.reverse
      (light + 0.05) / (dark + 0.05)
    end

    private

    # "@name" is a fixed color, a plain "#hex" is itself, anything else is the
    # school's value for that variable.
    def color_for(reference, values)
      return resolve(reference) if reference.start_with?("@", "#")

      values.fetch(reference)
    end

    def resolve(value)
      value.start_with?("@") ? fixed_colors.fetch(value[1..]) : value
    end

    def normalize_hex(value)
      hex = value.delete_prefix("#").upcase
      hex = hex.chars.map { |c| c * 2 }.join if hex.length == 3
      "##{hex}"
    end

    def luminance(color)
      r, g, b = color.delete_prefix("#")[0, 6].scan(/../).map do |pair|
        channel = pair.hex / 255.0
        (channel <= 0.03928) ? channel / 12.92 : ((channel + 0.055) / 1.055)**2.4
      end
      (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
    end
  end
end
