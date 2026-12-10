import type { NextPage } from 'next'
import Head from 'next/head'
import React, { useState, useRef, useEffect, useMemo } from 'react'
import { DateTime } from 'luxon'
import useLocalStorage from '../util/useLocalStorage'
import regions from '../data/regions.json'
import merchantsFile from '../data/merchants.json'
import { createTableData } from '../util/createTableData'
import WanderingMerchant, { MerchantRecord } from '../common/WanderingMerchant'
import { RegionKey, ServerKey } from '../util/types/types'
import {
  RegionTimeZoneMapping,
  resolveRegion,
  resolveServer,
} from '../util/static'
import { IconSettings } from '@tabler/icons-react'
import MerchantConfigModal from '../components/modals/MerchantConfigModal'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// Generated from the game client by lostark-timers-scraper; see ADR 0020.
const merchantRecords = merchantsFile.merchants as unknown as Record<
  string,
  MerchantRecord
>
const extractedAt = DateTime.fromISO(merchantsFile.extractedAt)

const Merchants: NextPage = (props) => {
  const { t } = useTranslation('merchants')
  const [regionTZName, setRegionTZName] = useLocalStorage<RegionKey>(
    'regionTZName',
    'North America'
  )
  const [selectedServer, setSelectedServer] = useLocalStorage<ServerKey>(
    'merchantServer',
    resolveServer('North America', undefined)
  )
  const isMounted = useRef(false);
  const defaultTheme = (): boolean => {
    // Defaults to system theme if unconfigured
    return Boolean(localStorage.getItem('darkMode') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches))
  }
  const [darkMode, setDarkMode] = useLocalStorage<boolean>('darkMode', defaultTheme)
  useEffect(()=> {
    //Prevents FoUC (Flash of Unstylized Content) by not refreshing on first mount
    if (!isMounted.current){ isMounted.current = true; return }

    document.documentElement.classList.toggle('dark', !!darkMode)
  }, [darkMode])

  const [currDate, setCurrDate] = useState<DateTime>(DateTime.now())
  // Derived from the region, not read back from localStorage: the old
  // stored value could be a legacy fixed offset like 'UTC-7' (ADR 0008).
  const regionTZ = RegionTimeZoneMapping[resolveRegion(regionTZName)]
  // Still written so /alarms, which reads this key, stays in sync.
  const [, setRegionTZ] = useLocalStorage<string>(
    'regionTZ',
    RegionTimeZoneMapping['North America']
  )

  const [serverTime, setServerTime] = useState<DateTime>(
    currDate.setZone(regionTZ)
  )
  const [viewLocalizedTime, setViewLocalizedTime] = useLocalStorage<boolean>(
    'viewLocalizedTime',
    true
  )
  const [view24HrTime, setView24HrTime] = useLocalStorage<boolean>(
    'view24HrTime',
    false
  )

  useEffect(() => {
    const timer = setInterval(() => {
      let now = DateTime.now()
      setCurrDate(now)
      setServerTime(now.setZone(regionTZ))
    }, 1000)
    return () => {
      clearInterval(timer) // Return a funtion to clear the timer so that it will stop being called on unmount
    }
  }, [regionTZName, regionTZ])

  useEffect(() => {
    if (regionTZ) setServerTime(DateTime.now().setZone(regionTZ))
  }, [regionTZName, regionTZ])
  const [merchantTableData, setMerchantTableData] = useState<
    Array<React.JSX.Element>
  >([])
  const [configOpen, setConfigOpen] = useState(false)

  const wanderingMerchants = useMemo(
    () =>
      Object.entries(merchantRecords).map(
        ([id, record]) => new WanderingMerchant(id, record)
      ),
    []
  )

  useEffect(() => {
    if (!regionTZName) return
    // Also migrates servers merged away in 2026 to where they went.
    const server = resolveServer(resolveRegion(regionTZName), selectedServer)
    if (server !== selectedServer) setSelectedServer(server)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionTZName])

  // Re-sort and re-render once a minute, not every second: each card runs
  // its own countdown timer.
  const minuteKey = serverTime.toFormat('yyyy-MM-dd HH:mm')
  useEffect(() => {
    const sorted = [...wanderingMerchants].sort((a, b) => {
      const activeA = a.inProgress(serverTime)
      const activeB = b.inProgress(serverTime)
      if (activeA && activeB) return a.name.localeCompare(b.name)
      if (activeA) return -1
      if (activeB) return 1
      const aSpawn = a.nextSpawnTime(serverTime)?.start?.toMillis() ?? Infinity
      const bSpawn = b.nextSpawnTime(serverTime)?.start?.toMillis() ?? Infinity
      if (aSpawn === bSpawn) return a.name.localeCompare(b.name)
      return aSpawn - bSpawn
    })

    setMerchantTableData(
      createTableData({
        events: sorted,
        serverTime: serverTime,
        currDate: currDate,
        viewLocalizedTime: viewLocalizedTime || false,
        view24HrTime: view24HrTime || false,
        isGameEvent: false,
      })
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionTZ, view24HrTime, viewLocalizedTime, wanderingMerchants, minuteKey])

  // Who is up now, and who spawns at the next slot (all merchants share the
  // same 04/10/16/22 slots, split by weekday pattern).
  const activeNow = wanderingMerchants.filter((m) => m.inProgress(serverTime))
  const nextSlotStart = wanderingMerchants
    .map((m) => m.nextSpawnTime(serverTime)?.start)
    .filter((d): d is DateTime => !!d)
    .sort((a, b) => a.toMillis() - b.toMillis())[0]
  const nextSlot = nextSlotStart
    ? wanderingMerchants.filter(
        (m) =>
          m.nextSpawnTime(serverTime)?.start?.toMillis() ===
          nextSlotStart.toMillis()
      )
    : []
  const displayZone = viewLocalizedTime ? currDate.zone : serverTime.zone
  const timeFormat = view24HrTime ? DateTime.TIME_24_SIMPLE : DateTime.TIME_SIMPLE
  const listNames = (ms: WanderingMerchant[]) =>
    ms
      .map((m) => m.name)
      .sort()
      .join(', ')
  return (
    <>
      <Head>
        <title>Merchants - Lost Ark Timer</title>
      </Head>
      <MerchantConfigModal open={configOpen} onOpenChange={setConfigOpen} />

      <div className="bg-background min-h-screen pb-16">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-6 lg:pl-20 lg:pr-6">
          <div className="bg-card mb-6 flex flex-col gap-2 rounded-lg border border-amber-500/40 p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4">
            <span className="inline-flex items-center self-start rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Work in Progress
            </span>
            <p className="text-muted-foreground text-sm">
              Schedules, spawn zones and stock now come straight from the
              game client. Live sightings (which spawn point, which card) are
              still coming: soon you&apos;ll be able to crowdsource them by
              voting reports up or down.
            </p>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                Wandering Merchants
              </h1>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Open merchant settings"
                className="size-11"
                onClick={() => setConfigOpen(true)}
              >
                <IconSettings className="size-5 transition hover:rotate-45" />
              </Button>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select
                  value={resolveRegion(regionTZName)}
                  onValueChange={(v) => {
                    const region = v as RegionKey
                    setRegionTZName(region)
                    setRegionTZ(RegionTimeZoneMapping[region])
                  }}
                >
                  <SelectTrigger size="sm" className="min-w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(regions).map((reg) => (
                      <SelectItem key={reg} value={reg.replace('-', ' ')}>
                        {reg.replace('-', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {regionTZName && (
                  <Select
                    value={selectedServer ?? ''}
                    onValueChange={(v) => setSelectedServer(v as ServerKey)}
                  >
                    <SelectTrigger size="sm" className="min-w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {regions[resolveRegion(regionTZName)].map((server) => (
                        <SelectItem key={server} value={server}>
                          {server}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="text-muted-foreground flex flex-col gap-0.5 text-sm tabular-nums lg:items-end">
                <div
                  className={cn(
                    'flex gap-2',
                    viewLocalizedTime && 'text-foreground font-medium'
                  )}
                >
                  <span>{t('common:current-time')}:</span>
                  <span suppressHydrationWarning>
                    {isMounted.current
                      ? currDate.toLocaleString(
                          view24HrTime
                            ? DateTime.TIME_24_WITH_SHORT_OFFSET
                            : DateTime.TIME_WITH_SHORT_OFFSET
                        )
                      : ''}
                  </span>
                </div>
                <div
                  className={cn(
                    'flex gap-2',
                    !viewLocalizedTime && 'text-foreground font-medium'
                  )}
                >
                  <span>{t('common:server-time')}:</span>
                  <span suppressHydrationWarning>
                    {isMounted.current
                      ? serverTime.toLocaleString(
                          view24HrTime
                            ? DateTime.TIME_24_WITH_SHORT_OFFSET
                            : DateTime.TIME_WITH_SHORT_OFFSET
                        )
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p
            className="text-muted-foreground mt-4 hidden text-sm sm:block"
            dangerouslySetInnerHTML={{
              __html: t('server-note-text', {
                timeType: viewLocalizedTime ? 'CURRENT TIME' : 'SERVER TIME',
              }),
            }}
          />
        </div>

        <div className="mx-auto w-full max-w-[1800px] px-4 lg:pl-20 lg:pr-6">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted-foreground">
              {t('data-source', { defaultValue: 'Data from the game client' })}{' '}
              · {t('extracted', { defaultValue: 'extracted' })}{' '}
              {extractedAt.toLocaleString(DateTime.DATE_MED)}
            </span>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="bg-card rounded-lg border p-4 shadow-sm">
              <p className="mb-2 text-sm font-semibold uppercase tracking-tight">
                {t('active-now', { defaultValue: 'On the map now' })}
              </p>
              <p className="text-sm">
                {isMounted.current && activeNow.length > 0
                  ? listNames(activeNow)
                  : '—'}
              </p>
            </div>
            <div className="bg-card rounded-lg border p-4 shadow-sm">
              <p className="mb-2 text-sm font-semibold uppercase tracking-tight">
                {t('next-slot', { defaultValue: 'Next spawn' })}
                {isMounted.current && nextSlotStart && (
                  <span
                    className="text-muted-foreground ml-2 font-mono font-normal tabular-nums"
                    suppressHydrationWarning
                  >
                    {nextSlotStart.setZone(displayZone).toLocaleString(timeFormat)}
                  </span>
                )}
              </p>
              <p className="text-sm">
                {(isMounted.current && listNames(nextSlot)) || '—'}
              </p>
            </div>
          </div>

          <table className="w-full">
            <tbody>{merchantTableData}</tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default Merchants
