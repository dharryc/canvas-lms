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

# Where a school sets its dark theme colors. The colors are checked for contrast
# (lib/dark_theme.rb) and can only be applied when every check passes.
# See doc/dark_mode.md.
class DarkThemesController < ApplicationController
  before_action :require_account_context
  before_action :require_account_management
  before_action :require_dark_theme_account
  before_action { |c| c.active_tab = "brand_configs" }

  def show
    add_crumb t("Themes"), account_brand_configs_path(@account)
    add_crumb t("Dark Theme")
    @page_title = join_title(t("Dark Theme"), @account.name)
    js_bundle :dark_theme_editor
    page_has_instui_topnav

    js_env({
      darkThemeEditor: {
        accountId: @account.id.to_s,
        themesUrl: account_brand_configs_path(@account),
        applied: @account.dark_brand_config_md5.present?,
        values: @account.dark_brand_config&.variables || {},
        variables: DarkTheme.variables.map { |name| { name:, label: BrandableCSS::VARIABLE_HUMAN_NAMES[name].call, default: DarkTheme.defaults[name] } }
      }
    })
    render html: "", layout: true
  end

  # Contrast results for colors that haven't been applied yet.
  def check
    variables, errors = DarkTheme.sanitize(params[:variables] || {})
    return render json: { errors: }, status: :bad_request if errors.any?

    render json: DarkTheme.check(variables)
  end

  def update
    variables, errors = DarkTheme.sanitize(params[:variables] || {})
    return render json: { errors: }, status: :bad_request if errors.any?

    result = DarkTheme.check(variables)
    return render json: result, status: :unprocessable_content unless result[:passed]

    old_md5 = @account.dark_brand_config_md5
    if variables.empty?
      @account.update!(dark_brand_config_md5: nil)
    else
      config = BrandConfig.for(variables:)
      config.save_unless_dup!
      config.save_dark_css_file!
      @account.update!(dark_brand_config_md5: config.md5)
    end
    BrandConfig.destroy_if_unused(old_md5) if old_md5 != @account.dark_brand_config_md5
    render json: result.merge(applied: @account.dark_brand_config_md5.present?)
  end

  # Goes back to Canvas's default dark colors.
  def destroy
    old_md5 = @account.dark_brand_config_md5
    @account.update!(dark_brand_config_md5: nil)
    BrandConfig.destroy_if_unused(old_md5)
    render json: { applied: false }
  end

  private

  # One dark theme for the whole institution, on its root account.
  def require_dark_theme_account
    return if @account.root_account? && @account.branding_allowed? && @account.feature_enabled?(:dark_mode)

    flash[:error] = t("Dark themes aren't available for this account.")
    redirect_to account_path(@account)
  end
end
