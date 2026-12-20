import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { readingGuideSourceKey } from '../../../reading/ui/readingGuideSource.ts'
import type { SubjectDocument } from '../../application/contentDocuments.ts'
import SubjectPath from '../SubjectPath.vue'

const course = (id: string, title: string) => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})
const chapter = (id: string, name: string, courses: ReturnType<typeof course>[]) => ({
  id,
  name,
  description: null,
  courses,
})
const subject = (chapters: ReturnType<typeof chapter>[]): SubjectDocument => ({
  id: 'maths',
  name: 'Maths',
  description: null,
  chapters,
})
const full = subject([
  chapter('parcours', 'Parcours', [course('maths/parcours/mode', 'Mode')]),
  chapter('fil-1', 'Fil 1', [course('maths/fil-1/a', 'A'), course('maths/fil-1/b', 'B')]),
  chapter('fil-2', 'Fil 2', [course('maths/fil-2/c', 'C')]),
  chapter('tips', 'Tips', [course('maths/tips/3eme', 'Tips 3ème')]),
])

async function mountPath(shown: SubjectDocument) {
  const guide = {
    grades: [{ id: '3eme', name: '3ème', rank: 0 }],
    courses: { 'maths/fil-1/a': { gradeRank: 0 } },
  }
  const path = mount(SubjectPath, {
    props: { subject: shown },
    global: {
      stubs: { RouterLink: RouterLinkStub },
      provide: {
        [readingGuideSourceKey as symbol]: { loadReadingGuide: () => Promise.resolve(guide) },
      },
    },
  })
  await flushPromises()
  return path
}

describe('SubjectPath', () => {
  it('lists every course in reading order, chapter after chapter, without paths nor tips', async () => {
    const path = await mountPath(full)
    expect(path.find('summary').text()).toBe("Les 3 cours, dans l'ordre")
    expect(path.findAll('h3').map((title) => title.text())).toEqual(['Fil 1', 'Fil 2'])
    expect(path.findAllComponents(RouterLinkStub).map((link) => link.props('to'))).toEqual([
      '/cours/maths/fil-1/a',
      '/cours/maths/fil-1/b',
      '/cours/maths/fil-2/c',
    ])
  })

  it('shows the school year of a course when it is known', async () => {
    const path = await mountPath(full)
    expect(path.findAll('.grade').map((grade) => grade.text())).toEqual(['3ème'])
  })

  it('shows nothing for a subject without course', async () => {
    const path = await mountPath(subject([chapter('parcours', 'Parcours', [])]))
    expect(path.find('details').exists()).toBe(false)
  })
})
