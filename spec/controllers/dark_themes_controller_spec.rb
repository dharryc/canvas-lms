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

require_relative "../spec_helper"

describe DarkThemesController do
  let(:account) { Account.default }
  let(:good) { { "ic-link-color" => "#7AB8F5" } }

  before do
    account.enable_feature!(:dark_mode)
    account_admin_user(account:)
    user_session(@admin)
    allow_any_instance_of(Account).to receive(:branding_allowed?).and_return(true)
  end

  describe "GET show" do
    it "gives the editor its variables and what is applied" do
      get :show, params: { account_id: account.id }
      expect(response).to be_successful
      editor = assigns[:js_env][:darkThemeEditor]
      expect(editor[:variables].pluck(:name)).to eq DarkTheme.variables
      expect(editor[:applied]).to be false
    end
  end

  describe "PUT update" do
    it "applies colors that pass and saves them on the account" do
      put :update, params: { account_id: account.id, variables: good }, format: :json
      expect(response).to be_successful
      expect(account.reload.dark_brand_config.variables).to eq good
      expect(account.dark_brand_config.dark_css_file).to exist
    end

    it "refuses colors that fail the contrast check" do
      put :update, params: { account_id: account.id, variables: { "ic-link-color" => "#222222" } }, format: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["results"].reject { |r| r["passed"] }).not_to be_empty
      expect(account.reload.dark_brand_config_md5).to be_nil
    end

    it "refuses variables a dark theme can't set" do
      put :update, params: { account_id: account.id, variables: { "ic-brand-Login-logo" => "#FFFFFF" } }, format: :json
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "POST check" do
    it "returns the results without saving" do
      post :check, params: { account_id: account.id, variables: { "ic-link-color" => "#222222" } }, format: :json
      expect(response.parsed_body["passed"]).to be false
      expect(account.reload.dark_brand_config_md5).to be_nil
    end
  end

  describe "DELETE destroy" do
    it "goes back to Canvas's default dark colors" do
      put :update, params: { account_id: account.id, variables: good }, format: :json
      delete :destroy, params: { account_id: account.id }, format: :json
      expect(account.reload.dark_brand_config_md5).to be_nil
    end
  end

  it "is not available without the dark_mode feature" do
    account.disable_feature!(:dark_mode)
    get :show, params: { account_id: account.id }
    expect(response).to redirect_to(account_path(account))
  end
end
