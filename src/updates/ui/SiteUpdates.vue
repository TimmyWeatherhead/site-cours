<script setup lang="ts">
/**
 * « Nouveautés » of the installed application, started with the site
 * (App.vue): the sheet comes from the package `nouveautes`, the site gives its
 * words, its colours and its version.
 */
import { defineNewsSheet, type NewsFollowDetail, type NewsSheetElement } from 'nouveautes'
import { onMounted, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { CONTENT_FOLDER } from '../../catalog/application/contentDocuments.ts'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { readOlderPublication } from '../application/olderPublication.ts'
import { readShownVersion, SHOWN_VERSION_META } from '../application/shownVersion.ts'
import { COURSE_NEWS, PATH_NEWS, PUBLICATION_FILE } from '../domain/sitePublication.ts'
import { UPDATE_RULES } from '../domain/updateRules.ts'

defineNewsSheet()
const router = useRouter()
const sheet = useTemplateRef<NewsSheetElement>('sheet')

onMounted(() => {
  const meta = document.querySelector<HTMLMetaElement>(`meta[name="${SHOWN_VERSION_META}"]`)
  const shown = readShownVersion(meta?.content)
  if (shown === undefined) return
  sheet.value?.start({
    shown,
    publicationUrl: `${import.meta.env.BASE_URL}${CONTENT_FOLDER}/${PUBLICATION_FILE}`,
    storageKeys: UPDATE_RULES.storageKeys,
    checkEveryMinutes: UPDATE_RULES.checkEveryMinutes,
    maxLines: UPDATE_RULES.maxLines,
    types: {
      [COURSE_NEWS]: { added: 'nouveau cours', updated: 'cours mis à jour' },
      [PATH_NEWS]: { added: 'nouveau parcours', updated: 'parcours mis à jour' },
    },
    words: {
      updateIntro: 'Une nouvelle version du site est en ligne.',
      appChanged: 'le site lui-même a changé : présentation, réglages ou corrections',
    },
    linkTo: (item) => router.resolve(`${COURSE_ROUTE}/${item.id}`).href,
    readOlderPublication,
  })
})

/** Opens the course without loading the whole site again. */
function follow(event: Event) {
  event.preventDefault()
  const { item } = (event as CustomEvent<NewsFollowDetail>).detail
  void router.push(`${COURSE_ROUTE}/${item.id}`)
}
</script>

<template>
  <news-sheet ref="sheet" @news-follow="follow" />
</template>

<style scoped>
news-sheet {
  --news-surface: var(--color-surface);
  --news-text: var(--color-text);
  --news-border: var(--color-border);
  --news-muted: var(--color-muted);
  --news-accent: var(--color-accent);
  --news-added: var(--color-green);
  --news-app: var(--color-violet);
  --news-button: linear-gradient(100deg, var(--color-accent), var(--color-violet));
  --news-button-text: var(--color-background);
}
</style>
