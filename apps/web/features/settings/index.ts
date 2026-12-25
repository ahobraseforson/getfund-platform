/**
 * Module: settings
 * Owns: app_settings (feature flags and runtime config; never secrets)
 *
 * Public interface. Import only from "@/features/settings". See technical-architecture.md §14.
 */
export { SETTINGS, SETTING_KEYS, isSettingKey, resolveSettings, type SettingKey, type Settings } from "./registry";
export { getSettings, getPublicSettings, listSettingRows, SETTINGS_TAG, type SettingRow } from "./server";
export { updateSetting, type UpdateSettingState } from "./actions";
