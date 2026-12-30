import type * as Blueprint from '@blueprintjs/core'
import type { ReactNode } from 'react'

import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { Income } from '../expedition-odds'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('react-redux', () => ({
  useSelector: () => ({ 1: { api_name: 'bucket' }, 10: { api_name: 'small box' } }),
}))
vi.mock('views/components/etc/icon', () => ({ MaterialIcon: () => null }))
// the tooltip's content is only in the DOM while hovering, so it is rendered apart here
vi.mock('@blueprintjs/core', async (importOriginal) => ({
  ...(await importOriginal<typeof Blueprint>()),
  Tooltip: ({ content, children }: { content: ReactNode; children: ReactNode }) => (
    <>
      <main>{children}</main>
      <aside>{content}</aside>
    </>
  ),
}))

describe('Income', () => {
  it('keeps furniture boxes out of the row and puts them in the tooltip', () => {
    const html = renderToStaticMarkup(
      <Income
        income={[0, 0, 0, 80]}
        items={[
          [1, 2],
          [10, 1],
        ]}
      />,
    )
    const [row, tooltip] = html.split('<aside>')
    expect(row).not.toContain('resources:small box')
    expect(row).toContain('×2')
    expect(tooltip).toContain('resources:small box')
  })

  it('has no tooltip without a furniture box', () => {
    const html = renderToStaticMarkup(<Income income={[30, 0, 0, 0]} items={[[1, 2]]} />)
    expect(html).not.toContain('<aside>')
  })
})
