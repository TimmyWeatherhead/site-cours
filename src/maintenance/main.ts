/**
 * Entry of maintenance.html: the maintenance page alone, without the
 * catalog, the router or the service worker. The theme is the one the
 * visitor chose on the site.
 */
import { createApp } from 'vue'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '../app/styles/base.css'
import {
  applyDisplayPreferences,
  readDisplayPreferences,
} from '../app/display/displayPreferences.ts'
import MaintenancePage from './ui/MaintenancePage.vue'

try {
  applyDisplayPreferences(document.documentElement, readDisplayPreferences(window.localStorage))
} catch {
  // Storage refused (private browsing): the default theme stays.
}
createApp(MaintenancePage).mount('#app')
