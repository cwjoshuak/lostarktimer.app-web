import React, { useState, useEffect } from 'react'
import { DateTime, Zone } from 'luxon'
import WanderingMerchant from '../common/WanderingMerchant'
import useLocalStorage from '../util/useLocalStorage'
import { useTranslation } from 'react-i18next'
import {
  gradeClass,
  groupItems,
  itemIconURL,
  localizedName,
  locationImages,
} from '../util/merchantDisplay'

import { cn } from '@/lib/utils'

interface CellProps {
  merchant: WanderingMerchant
  serverTime: DateTime
  localizedTZ: Zone
  view24HrTime: boolean
}

const CATEGORY_LABEL_KEYS = {
  rapport: 'rapport',
  cards: 'card',
  cooking: 'cooking',
  other: 'other',
} as const

const openLocationImage = (imageUrl: string, title: string) => {
  window.open(
    `https://i.imgur.com/${imageUrl}`,
    title,
    'left=20,top=20,width=1000,height=600,toolbar=0,resizable=1,noopener=1,noreferrer=1'
  )
}

const MerchantTableCell = (props: CellProps): React.ReactElement => {
  const { t, i18n } = useTranslation('merchants')
  const { merchant, serverTime, localizedTZ, view24HrTime } = props
  const name = (key: string, english: string | null) =>
    localizedName(t, i18n.language ?? 'en', key, english ?? '')

  const [hideMerchantItems] = useLocalStorage<boolean>(
    'hideMerchantItems',
    false
  )
  const [hidePotentialSpawns] = useLocalStorage<boolean>(
    'hidePotentialMerchantLocationSpawns',
    false
  )

  const computeCountdown = () => {
    const next = merchant.nextSpawnTime(DateTime.now().setZone(serverTime.zone))
    if (!next?.start) return null
    return next.start.diff(DateTime.now())
  }

  const [nextSpawnCountdown, setNextSpawnCountdown] = useState(
    computeCountdown()
  )
  useEffect(() => {
    const timer = setInterval(() => setNextSpawnCountdown(computeCountdown()), 1000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const timeFormat = view24HrTime ? DateTime.TIME_24_SIMPLE : DateTime.TIME_SIMPLE
  const activeWindow = merchant.inProgress(serverTime)
  const nextSpawnLabel = merchant
    .nextSpawnTime(serverTime)
    ?.start?.setZone(localizedTZ)
    .toLocaleString(timeFormat)

  return (
    <td className="basis-full p-2 align-top md:basis-1/2">
      <div
        className={cn(
          'group bg-card flex flex-col gap-3 rounded-lg border p-4 shadow-sm transition',
          // Same amber ring the alarms page draws around events in the
          // notify window: the merchant is on the map right now.
          activeWindow && 'ring-2 ring-amber-500/40',
          !activeWindow && 'opacity-70'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'text-base font-semibold uppercase tracking-tight',
                activeWindow && 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {merchant.name}{' '}
              <span className="text-muted-foreground font-normal normal-case">
                ({name(`locations.${merchant.continent}`, merchant.continent)})
              </span>
              {activeWindow?.start && activeWindow.end && (
                <span className="ml-2 text-xs font-mono text-amber-600 dark:text-amber-300">
                  {activeWindow.start.setZone(localizedTZ).toLocaleString(timeFormat)}{' '}
                  –{' '}
                  {activeWindow.end.setZone(localizedTZ).toLocaleString(timeFormat)}
                </span>
              )}
            </p>

            <div className="text-muted-foreground mt-2 flex items-baseline gap-2 text-sm">
              <span className="uppercase">{t('next-spawn')}:</span>
              <span className="font-mono tabular-nums">{nextSpawnLabel}</span>
              {!activeWindow && nextSpawnCountdown && (
                <span className="text-amber-600 dark:text-amber-300 font-mono text-xs">
                  {nextSpawnCountdown.toFormat('hh:mm:ss')}
                </span>
              )}
            </div>
          </div>

          {!hidePotentialSpawns && (
            <div className="text-muted-foreground w-36 shrink-0 text-right text-xs">
              <div className="mb-1 uppercase">{t('potential-spawns')}</div>
              <ul className="space-y-0.5">
                {merchant.spawnZones.map(({ zoneId, name: zone }) => {
                  const label = name(`locations.${zone}`, zone)
                  const imgs = locationImages(zone)
                  return (
                    <li key={`${merchant.id}-${zoneId}`}>
                      {imgs.length === 0 ? (
                        <span>{label}</span>
                      ) : (
                        imgs.map((img, idx) => (
                          <button
                            key={img}
                            type="button"
                            onClick={() => openLocationImage(img, label)}
                            className="block w-full text-right text-blue-500 underline-offset-4 hover:underline"
                          >
                            {label}
                            {imgs.length > 1 ? ` (${idx + 1})` : ''}
                          </button>
                        ))
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>

        {!hideMerchantItems && (
          <div className="grid grid-cols-2 gap-3 border-t pt-3 xl:grid-cols-4">
            {groupItems(merchant.items).map(({ category, items }) => (
              <div key={`${merchant.id}-${category}`}>
                <p className="mb-1 text-xs font-semibold uppercase">
                  {t(CATEGORY_LABEL_KEYS[category], {
                    defaultValue: category === 'other' ? 'Other' : category,
                  })}
                </p>
                <ul className="space-y-1">
                  {items.map((item) => {
                    const label = name(`items.${item.itemId}.name`, item.name)
                    return (
                      <li
                        key={`${merchant.id}-${item.itemId}`}
                        className={cn(
                          'flex items-center gap-2 text-xs',
                          gradeClass(item.grade)
                        )}
                      >
                        {item.icon && (
                          <img
                            src={itemIconURL(item.icon)}
                            alt={label}
                            width={20}
                            height={20}
                            loading="lazy"
                            decoding="async"
                            className="size-5 shrink-0 rounded-sm"
                          />
                        )}
                        <span className="truncate">{label}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </td>
  )
}

export default MerchantTableCell
