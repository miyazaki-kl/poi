import type { RootState } from 'views/redux/reducer-factory'

import { ResizeSensor, SegmentedControl } from '@blueprintjs/core'
import { range } from 'lodash'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { MaterialIcon } from 'views/components/etc/icon'
import { useResourceHistory } from 'views/services/resource-history'

/** How many of the latest recorded days are drawn */
const SHOWN_DAYS = 30

/** The two sets of `info.resources`: their amounts are too far apart to share a scale */
const groups = {
  resources: { label: 'main:ChartResources', materials: [0, 1, 2, 3] },
  items: { label: 'main:ChartItems', materials: [4, 5, 6, 7] },
} as const

type Group = keyof typeof groups

const isGroup = (value: string): value is Group => value in groups

/* told apart by these, in this order, and named again with their icons in the legend */
const colors = ['#338ced', '#e76624', '#00a888', '#d28e05']

const MARGIN = { top: 8, right: 20, bottom: 18, left: 52 }

const Root = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-variant-numeric: tabular-nums;
`

const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 12px;
`

const Item = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;

  img,
  svg {
    height: 16px;
    width: 16px;
  }
`

const Key = styled.span<{ $color: string }>`
  width: 10px;
  height: 3px;
  background-color: ${({ $color }) => $color};
`

const Plot = styled.div`
  flex: 1;
  min-height: 120px;
  position: relative;

  svg.chart {
    position: absolute;
    inset: 0;
  }

  text {
    fill: currentcolor;
    opacity: 0.6;
    font-size: 11px;
  }
`

const Tooltip = styled.div`
  position: absolute;
  top: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  background-color: rgb(20 24 28 / 0.92);
  color: #fff;
  pointer-events: none;
  white-space: nowrap;
  z-index: 1;
`

const Empty = styled.div`
  opacity: 0.6;
  padding: 8px 0;
`

const signed = (value: number) => (value > 0 ? `+${value}` : value === 0 ? '±0' : String(value))

/** Round steps covering `min` to `max`, about four of them */
const scaleTicks = (min: number, max: number) => {
  const raw = Math.max(max - min, 1) / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, power * ([1, 2, 5, 10].find((n) => n * power >= raw) ?? 10))
  const low = Math.floor(min / step)
  const high = Math.max(Math.ceil(max / step), low + 1)
  return range(low, high + 1).map((n) => n * step)
}

/** The amounts at the end of each recorded day, as lines */
export const ResourceChart = () => {
  const { t } = useTranslation('main')
  const memberId = useSelector((state: RootState) => state.info?.basic?.api_member_id)
  const history = useResourceHistory(memberId)
  const [group, setGroup] = useState<Group>('resources')
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [hovered, setHovered] = useState<number>()

  const dates = Object.keys(history).sort().slice(-SHOWN_DAYS)
  const { materials } = groups[group]
  const values = dates.flatMap((date) => materials.map((i) => history[date].last[i]))
  const ticks = scaleTicks(Math.min(...values), Math.max(...values))
  const [low, high] = [ticks[0], ticks[ticks.length - 1]]

  // placed by date, so that a day without a record leaves its gap
  const times = dates.map((date) => Date.parse(date))
  const span = times.length > 1 ? times[times.length - 1] - times[0] : 0
  const inner = {
    width: Math.max(0, size.width - MARGIN.left - MARGIN.right),
    height: Math.max(0, size.height - MARGIN.top - MARGIN.bottom),
  }
  const x = (i: number) =>
    MARGIN.left + (span ? ((times[i] - times[0]) / span) * inner.width : inner.width / 2)
  const y = (value: number) => MARGIN.top + ((high - value) / (high - low)) * inner.height
  const labelEvery = Math.max(1, Math.ceil(dates.length / Math.max(1, inner.width / 56)))
  const shortDate = (date: string) => date.slice(5).replace('-', '/')

  const hover = (event: React.PointerEvent<SVGSVGElement>) => {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left
    const distance = (i: number) => Math.abs(x(i) - at)
    setHovered(dates.map((_, i) => i).sort((a, b) => distance(a) - distance(b))[0])
  }
  const shown = hovered != null && hovered < dates.length ? hovered : undefined

  return (
    <Root className="resource-chart">
      <Legend>
        <SegmentedControl
          size="small"
          options={Object.entries(groups).map(([value, { label }]) => ({ label: t(label), value }))}
          value={group}
          onValueChange={(value) => isGroup(value) && setGroup(value)}
        />
        {materials.map((material, i) => (
          <Item key={material} title={t(`main:Material.${material}`)}>
            <Key $color={colors[i]} />
            <MaterialIcon materialId={material + 1} />
            {dates.length > 0 && history[dates[dates.length - 1]].last[material]}
          </Item>
        ))}
      </Legend>
      {dates.length === 0 ? (
        <Empty>{t('main:ChartNoRecord')}</Empty>
      ) : (
        <ResizeSensor
          onResize={([entry]) => {
            const { width, height } = entry.contentRect
            setSize({ width, height })
          }}
        >
          <Plot>
            <svg
              className="chart"
              width={size.width}
              height={size.height}
              onPointerMove={hover}
              onPointerLeave={() => setHovered(undefined)}
            >
              {ticks.map((tick) => (
                <g key={tick}>
                  <line
                    x1={MARGIN.left}
                    x2={MARGIN.left + inner.width}
                    y1={y(tick)}
                    y2={y(tick)}
                    stroke="currentColor"
                    opacity={0.12}
                  />
                  <text x={MARGIN.left - 6} y={y(tick) + 4} textAnchor="end">
                    {tick.toLocaleString('en-US')}
                  </text>
                </g>
              ))}
              {dates.map((date, i) =>
                // counted back from the latest, which is always named
                (dates.length - 1 - i) % labelEvery === 0 ? (
                  <text key={date} x={x(i)} y={size.height - 4} textAnchor="middle">
                    {shortDate(date)}
                  </text>
                ) : null,
              )}
              {shown != null && (
                <line
                  x1={x(shown)}
                  x2={x(shown)}
                  y1={MARGIN.top}
                  y2={MARGIN.top + inner.height}
                  stroke="currentColor"
                  opacity={0.4}
                />
              )}
              {materials.map((material, series) => (
                <g key={material} fill={colors[series]} stroke={colors[series]}>
                  <polyline
                    fill="none"
                    strokeWidth={2}
                    points={dates
                      .map((date, i) => `${x(i)},${y(history[date].last[material])}`)
                      .join(' ')}
                  />
                  {dates.map((date, i) => (
                    <circle
                      key={date}
                      cx={x(i)}
                      cy={y(history[date].last[material])}
                      r={i === shown ? 4 : 2.5}
                    />
                  ))}
                </g>
              ))}
            </svg>
            {shown != null && (
              <Tooltip
                style={
                  x(shown) > size.width / 2
                    ? { right: size.width - x(shown) + 8 }
                    : { left: x(shown) + 8 }
                }
              >
                <div>{shortDate(dates[shown])}</div>
                {materials.map((material, i) => {
                  const value = history[dates[shown]].last[material]
                  const before = shown > 0 ? history[dates[shown - 1]].last[material] : undefined
                  return (
                    <div key={material}>
                      <Item>
                        <Key $color={colors[i]} />
                        {t(`main:Material.${material}`)} {value}
                        {before != null && ` (${signed(value - before)})`}
                      </Item>
                    </div>
                  )
                })}
              </Tooltip>
            )}
          </Plot>
        </ResizeSensor>
      )}
    </Root>
  )
}
