import type { APIMstShip } from 'kcsapi/api_start2/getData/response'

import React from 'react'
import { useTranslation } from 'react-i18next'
import { styled } from 'styled-components'
import { MaterialIcon } from 'views/components/etc/icon'

const Amounts = styled.span`
  display: grid;
  grid-template-columns: 14px minmax(3ch, max-content);
  align-items: center;
  gap: 2px 4px;
  font-size: 11px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  text-align: end;

  img {
    width: 14px;
    height: 14px;
  }
`

export function fullSupplyCost(amount: number | undefined, level: number) {
  if (amount !== undefined && amount > 0 && level >= 100) {
    return Math.max(1, Math.floor((amount * 85) / 100))
  }
  return amount
}

export const SupplyCost = ({
  master,
  level,
  className,
}: {
  master: Pick<APIMstShip, 'api_fuel_max' | 'api_bull_max'>
  level: number
  className?: string
}) => {
  const { t } = useTranslation('main')
  return (
    <Amounts className={className}>
      <MaterialIcon materialId={1} alt={t('Material.0')} />
      <span>{fullSupplyCost(master.api_fuel_max, level) ?? '–'}</span>
      <MaterialIcon materialId={2} alt={t('Material.1')} />
      <span>{fullSupplyCost(master.api_bull_max, level) ?? '–'}</span>
    </Amounts>
  )
}
