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
#

describe DarkTheme do
  describe ".check" do
    it "passes with Canvas's default dark colors" do
      expect(DarkTheme.check({})[:passed]).to be true
    end

    it "fails links that are too dark for the page and names the pairs" do
      result = DarkTheme.check({ "ic-link-color" => "#222222" })
      expect(result[:passed]).to be false
      expect(result[:results].reject { |r| r[:passed] }.pluck(:id)).to eq %w[link-surface link-surface-secondary]
    end

    it "fails button text that can't be read on its button" do
      result = DarkTheme.check({ "ic-brand-button--primary-text" => "#2B7ABC" })
      expect(result[:results].find { |r| r[:id] == "button-primary-text" }[:passed]).to be false
    end
  end

  describe ".sanitize" do
    it "keeps valid colors, upcases them and expands short ones" do
      clean, errors = DarkTheme.sanitize({ "ic-link-color" => "#abc" })
      expect(clean).to eq({ "ic-link-color" => "#AABBCC" })
      expect(errors).to be_empty
    end

    it "rejects unknown variables and things that aren't hex colors" do
      clean, errors = DarkTheme.sanitize({ "bogus" => "#fff", "ic-brand-primary" => "red" })
      expect(clean).to be_empty
      expect(errors.length).to eq 2
    end

    it "ignores blanks" do
      expect(DarkTheme.sanitize({ "ic-link-color" => "" })).to eq [{}, []]
    end
  end
end
