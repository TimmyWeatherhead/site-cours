<script setup lang="ts">
/** What the law asks for, and how to read the map; each rule links to its official source. */
interface Rule {
  readonly title: string
  readonly text: string
  readonly source?: { readonly name: string; readonly url: string }
}

const RULES: readonly Rule[] = [
  {
    title: 'Règlement machines',
    text: 'Une machine mise sur le marché à partir du 20 janvier 2027 relève du règlement (UE) 2023/1230. Avant, c’est la directive 2006/42/CE.',
    source: { name: 'EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2023/1230/oj' },
  },
  {
    title: 'Machine modifiée',
    text: 'Une modification substantielle fait de celui qui la réalise un fabricant. Le dossier de modification sert à trancher ce point.',
    source: {
      name: 'INRS',
      url: 'https://www.inrs.fr/publications/juridique/focus-juridiques/nouveau-reglement-machines.html',
    },
  },
  {
    title: 'Plan de prévention',
    text: 'Écrit avant les travaux dès 400 heures prévues sur 12 mois, ou pour tout travail dangereux de la liste officielle.',
    source: {
      name: 'Code du travail, R4512-7',
      url: 'https://code.travail.gouv.fr/code-du-travail/r4512-7',
    },
  },
  {
    title: 'Représentants du personnel',
    text: 'Ils sont consultés sur une nouvelle technologie ou un aménagement important des conditions de travail.',
    source: {
      name: 'Code du travail, L2312-8',
      url: 'https://code.travail.gouv.fr/code-du-travail/l2312-8',
    },
  },
  {
    title: 'Amiante et polluants',
    text: 'Celui qui commande les travaux fait chercher l’amiante avant, y compris dans les équipements.',
    source: {
      name: 'Code du travail, R4412-97',
      url: 'https://code.travail.gouv.fr/code-du-travail/r4412-97',
    },
  },
  {
    title: 'Coordination SPS',
    text: 'Obligatoire quand plusieurs entreprises interviennent sur un chantier de bâtiment ou de génie civil. Le niveau dépend de la taille du chantier.',
    source: {
      name: 'INRS',
      url: 'https://www.inrs.fr/metiers/btp/coordination-sps/reglementation.html',
    },
  },
  {
    title: 'Installation classée',
    text: 'Pour un site autorisé, l’exploitant signale au préfet tout changement notable. Les autres régimes sont à vérifier avec HSE.',
    source: {
      name: 'AIDA, Ineris',
      url: 'https://aida.ineris.fr/inspection-icpe/principes-reglementaires/modifications-icpe',
    },
  },
  {
    title: 'Vente d’un moyen',
    text: 'Vendre, louer ou prêter un équipement d’occasion demande un certificat de conformité remis au preneur.',
    source: {
      name: 'Code du travail, R4313-14',
      url: 'https://code.travail.gouv.fr/code-du-travail/r4313-14',
    },
  },
  {
    title: 'Maître d’œuvre, deux lectures',
    text: 'La carte suit la lecture interne : le client est maître d’ouvrage, le chef de projet et le bureau d’étude sont maîtres d’œuvre. Un contrat nomme plutôt l’entreprise et le fournisseur.',
  },
  {
    title: 'Documents récurrents',
    text: 'Point d’avancement, tableau de bord et factures reviennent plusieurs fois. Ils sont placés une seule fois, à leur première apparition.',
  },
]
</script>

<template>
  <div>
    <ul>
      <li v-for="rule in RULES" :key="rule.title">
        <h3>{{ rule.title }}</h3>
        <p>{{ rule.text }}</p>
        <a v-if="rule.source" :href="rule.source.url" class="external">{{ rule.source.name }}</a>
      </li>
    </ul>
    <p class="hint">
      Rédacteurs, valideurs et décideurs sont une proposition tirée des usages : chaque entreprise a
      sa propre organisation.
    </p>
  </div>
</template>

<style scoped>
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
  gap: 1.1rem 2rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

h3 {
  margin: 0 0 0.2rem;
  font-size: 1.05rem;
}

p {
  margin: 0;
}

.hint {
  margin-top: 1.25rem;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
