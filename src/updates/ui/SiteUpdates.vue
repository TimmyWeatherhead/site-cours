<script setup lang="ts">
/** « Nouveautés » of the installed application, started with the site (App.vue). */
import { onBeforeUnmount } from 'vue'
import { browserDevice } from './browserDevice.ts'
import { startSiteUpdates } from './siteUpdates.ts'
import UpdateSheet from './UpdateSheet.vue'

const updates = startSiteUpdates(browserDevice(import.meta.env.BASE_URL))
onBeforeUnmount(() => updates.stop())
</script>

<template>
  <UpdateSheet
    :sheet="updates.sheet.value"
    @update="updates.update()"
    @later="updates.later()"
    @dismiss="updates.dismiss()"
  />
</template>
