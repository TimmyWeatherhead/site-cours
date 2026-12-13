<script setup lang="ts">
/**
 * Legal notice (« Mentions légales », 9), asked of every site published in
 * France (LCEN, article 6): who publishes the site, who hosts it, under which
 * licence the courses are, and what the site does with personal data. The
 * author and the licence are those of the root index.md; the contact is the
 * issues of the course repository (chosen on 2026-12-03).
 */
import { computed, ref } from 'vue'
import { browseCatalog } from '../../catalog/application/browseCatalog.ts'
import { licenceUrl } from '../../catalog/domain/licenceUrl.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { CONTACT_LINK } from '../footer/sourceLinks.ts'
import voicesJson from '../../../config/voices.json'
import { readVoiceCatalog } from '../../speech/domain/voice.ts'
import { licenceText } from '../../speech/ui/voiceLabels.ts'
import { readingAloudAllowed } from '../../speech/application/readingAloudSwitch.ts'

/** Date of the last change of this text, to update with it. */
const UPDATED = { datetime: '2026-12-06', text: '6 décembre 2026' }
const HOST_LINK = 'https://pages.github.com/'
const HOST_PRIVACY_LINK =
  'https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement'

setPageTitle('Mentions légales')

/** The voices of the reading aloud and the engine that computes them (config/voices.json). */
const { catalog: voices } = readVoiceCatalog(voicesJson)
const VOICE_SOURCE = voicesJson.source.repository
/** With reading aloud off (config/site.json), no voice is used, so none is credited. */
const canListen = readingAloudAllowed()

const author = ref<string | null>(null)
const licence = ref<string | null>(null)

browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status !== 'found') return
    author.value = result.catalog.author?.trim() || null
    licence.value = result.catalog.licence?.trim() || null
  },
  () => {},
)

const licenceLink = computed(() => (licence.value ? licenceUrl(licence.value) : null))
</script>

<template>
  <main class="legal-page">
    <p class="command" aria-hidden="true"><span class="prompt">$ cat</span> mentions-legales.md</p>
    <h1 class="aurora-title">Mentions légales</h1>
    <p class="updated">
      Mises à jour le <time :datetime="UPDATED.datetime">{{ UPDATED.text }}</time>
    </p>

    <h2 class="section-mark">Éditeur du site</h2>
    <p>
      Ce site est un site personnel et non commercial, édité par
      <strong v-if="author">{{ author }}</strong><template v-else>l'auteur des cours</template>, qui
      en est aussi le directeur de la publication.
    </p>
    <p>Contact : <a :href="CONTACT_LINK" class="external">ouvrir une demande sur GitHub</a></p>

    <h2 class="section-mark">Hébergement</h2>
    <p>
      GitHub Pages, service de <strong>GitHub, Inc.</strong><br />
      88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis<br />
      <a :href="HOST_LINK" class="external">pages.github.com</a>
    </p>

    <h2 class="section-mark">Propriété intellectuelle</h2>
    <p>
      <template v-if="licence">
        Les cours sont publiés sous licence
        <a v-if="licenceLink" :href="licenceLink" class="external">{{ licence }}</a><template
          v-else
          >{{ licence }}</template
        >.
      </template>
      Le code du site est sous licence MIT.
    </p>

    <template v-if="canListen">
      <h2 class="section-mark">Voix de la lecture à voix haute</h2>
      <div class="voice-credits">
        <p>
          Les voix sont calculées dans ton navigateur, à partir de modèles
          <a :href="VOICE_SOURCE" class="external">Piper</a> entraînés sur des enregistrements
          libres. Seules des voix dont la licence libre est vérifiée à chaque publication sont
          proposées.
        </p>
        <ul>
          <li v-for="model in voices.models" :key="model.id">
            {{ model.credit }} : licence {{ licenceText(model.licence) }}
          </li>
        </ul>
        <p>Logiciels qui calculent la voix :</p>
        <ul>
          <li v-for="part in voices.engine" :key="part.name">
            <a :href="part.url" class="external">{{ part.name }}</a> : licence {{ part.licence }}
          </li>
        </ul>
      </div>
    </template>

    <h2 class="section-mark">Données personnelles et cookies</h2>
    <ul>
      <li>Aucun cookie, aucune mesure d'audience, aucun compte.</li>
      <li>
        Tes réglages (thème, taille du texte, sommaire ouvert, voix et vitesse de lecture), ta
        progression de lecture et les cours gardés hors ligne restent dans ton navigateur et ne sont
        jamais envoyés. La page « Réviser » permet d'effacer ta progression.
      </li>
      <li>
        Comme tout hébergeur, GitHub enregistre l'adresse IP des visiteurs pour la sécurité du
        service : voir sa
        <a :href="HOST_PRIVACY_LINK" class="external">déclaration de confidentialité</a>.
      </li>
    </ul>
  </main>
</template>

<style scoped>
.legal-page {
  max-width: 46rem;
  margin: 0 auto;
  padding: 1rem;
  line-height: 1.7;
}

.command {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.prompt {
  color: var(--color-green);
}

.updated {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

h2 {
  margin: 2rem 0 0.5rem;
  font-size: 1.3rem;
}

/* Leaves the site: an arrow, read out by screen readers as « (autre site) ». */
.external::after {
  content: ' ↗' / ' (autre site)';
}
</style>
