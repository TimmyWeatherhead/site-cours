/** A small map for the tests: two phases, three documents, one kind of project. */
import type { DocumentMap } from '../../domain/documentMap.ts'

export const smallProjectMap: DocumentMap = {
  groups: [
    { id: 'owner', name: 'Maîtrise d’ouvrage', role: 'exprime le besoin' },
    { id: 'lead', name: 'Maîtrise d’œuvre', role: 'pilote' },
  ],
  actors: [
    { id: 'client', group: 'owner', name: 'Client', shortName: 'Client' },
    { id: 'lead', group: 'lead', name: 'Chef de projet', shortName: 'Chef' },
  ],
  phases: [
    {
      id: 'need',
      name: 'Besoin',
      gate: {
        name: 'Accord d’étude',
        question: 'Le problème est réel ?',
        decider: 'client',
        evidence: ['need-statement'],
      },
    },
    {
      id: 'commissioning',
      name: 'Mise en service',
      gate: {
        name: 'Production autorisée',
        question: 'Le moyen tient le besoin ?',
        decider: 'client',
        evidence: ['test-report'],
      },
      variant: {
        without: 'run',
        name: 'Fin des travaux',
        gateName: 'Travaux acceptés',
        question: 'La zone est propre ?',
      },
    },
  ],
  documents: [
    {
      id: 'need-statement',
      phase: 'need',
      title: 'Expression du besoin',
      purpose: 'Dire ce qui doit changer.',
      author: 'client',
      approver: 'client',
      contributors: [],
      recipients: ['lead'],
      inputs: [],
      assistant: 'draft',
      courses: ['conception/besoin/bete-a-cornes', 'conception/besoin/retire'],
    },
    {
      id: 'disposal-proof',
      phase: 'need',
      title: 'Preuves d’élimination',
      purpose: 'Bordereaux signés.',
      author: 'lead',
      approver: 'client',
      contributors: [],
      recipients: [],
      inputs: ['need-statement'],
      assistant: 'check',
      courses: [],
      when: { all: ['scrapping'] },
    },
    {
      id: 'test-report',
      phase: 'commissioning',
      title: 'PV d’essais',
      purpose: 'Prouver que le moyen tient le besoin.',
      author: 'lead',
      approver: 'client',
      contributors: [],
      recipients: [],
      inputs: ['need-statement', 'disposal-proof'],
      assistant: 'prepare',
      courses: [],
      when: { all: ['run'] },
    },
  ],
  traits: [
    { id: 'run', name: 'Moyen mis en service' },
    { id: 'scrapping', name: 'Mise au rebut' },
  ],
  mainThread: ['need-statement', 'test-report'],
  courses: [
    { id: 'conception/besoin/bete-a-cornes', why: 'Poser le besoin.' },
    { id: 'conception/besoin/retire', why: 'Cours retiré du site.' },
  ],
  general: {
    name: 'Projet courant',
    scope: 'Acheter une machine neuve.',
    traits: ['run'],
    decisive: ['test-report'],
  },
  domains: [
    {
      id: 'lifecycle',
      name: 'Cycle de vie',
      aim: 'finir proprement',
      types: [
        {
          id: 'scrap',
          name: 'Mise au rebut',
          scope: 'Démonter et éliminer.',
          watch: 'Attends les bordereaux.',
          traits: ['scrapping'],
          decisive: ['disposal-proof'],
        },
      ],
    },
  ],
}
