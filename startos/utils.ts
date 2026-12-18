import { readFile, stat } from 'node:fs/promises'
import { z } from '@start9labs/start-sdk'
import { i18n } from './i18n'
import { sdk } from './sdk'

export const uiPort = 8080

export const dataDir = '/data'

export const sourceIds = [
  'none',
  'ipfire',
  'dbip',
  'maxmind',
  'ipinfo',
  'ip2location',
] as const

export type SourceId = (typeof sourceIds)[number]

type Download = {
  name: string
  /** Files that echoip-geoupdate writes into the data directory. */
  files: string[]
  /** echoip's flags for reading those files. */
  flags: string[]
  /** How often echoip-geoupdate checks for a new release. */
  interval: string
}

const at = (file: string) => `${dataDir}/${file}`

export const downloads: Record<Exclude<SourceId, 'none'>, Download> = {
  ipfire: {
    name: 'IPFire Location',
    files: ['location.db'],
    flags: ['-ipfire', at('location.db')],
    interval: '24h',
  },
  dbip: {
    name: 'DB-IP Lite',
    files: ['city.mmdb', 'asn.mmdb'],
    flags: ['-f', at('city.mmdb'), '-c', at('city.mmdb'), '-a', at('asn.mmdb')],
    interval: '24h',
  },
  maxmind: {
    name: 'MaxMind GeoLite2',
    files: ['country.mmdb', 'city.mmdb', 'asn.mmdb'],
    flags: [
      '-f',
      at('country.mmdb'),
      '-c',
      at('city.mmdb'),
      '-a',
      at('asn.mmdb'),
    ],
    interval: '24h',
  },
  ipinfo: {
    name: 'IPinfo Lite',
    files: ['ipinfo.mmdb'],
    flags: ['-ipinfo', at('ipinfo.mmdb')],
    interval: '24h',
  },
  ip2location: {
    name: 'IP2Location LITE',
    files: ['ip2location.bin'],
    flags: ['-ip2location', at('ip2location.bin')],
    interval: '168h',
  },
}

export const dataMount = (readonly: boolean) =>
  sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: dataDir,
    readonly,
  })

export const geoupdateEnv = (s: {
  maxmindAccountId?: string
  maxmindLicenseKey?: string
  ipinfoToken?: string
  ip2locationToken?: string
}) => ({
  MAXMIND_ACCOUNT_ID: s.maxmindAccountId,
  GEOIP_LICENSE_KEY: s.maxmindLicenseKey,
  IPINFO_TOKEN: s.ipinfoToken,
  IP2LOCATION_TOKEN: s.ip2locationToken,
})

const readJson = <T>(file: string, shape: z.ZodType<T>) =>
  readFile(sdk.volumes.main.subpath(file), 'utf8').then(
    (raw) => shape.safeParse(JSON.parse(raw)).data ?? null,
    () => null,
  )

/** The outcome of echoip-geoupdate's latest check, from the file that it writes after each one. */
export const readCheck = async (source: SourceId) => {
  const check = await readJson(
    '.status.json',
    z.object({
      source: z.string(),
      checked: z.coerce.date(),
      error: z.string().optional(),
    }),
  )
  return check?.source === source ? check : null
}

const time = (d: Date) =>
  `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`

/** The lines of the Location Data Status form and of its result. */
export const statusLines = async (source: Exclude<SourceId, 'none'>) => {
  const download = downloads[source]
  const check = await readCheck(source)
  const files = await Promise.all(
    download.files.map(async (f) => {
      const downloaded = await stat(sdk.volumes.main.subpath(f)).then(
        (s) => s.mtime,
        () => null,
      )
      const published =
        downloaded &&
        (await readJson(
          `.${f}.state`,
          z.object({ lastModified: z.coerce.date() }),
        ))
      return {
        key: f.replace('.', '_'),
        name: f,
        value: !downloaded
          ? i18n('Not downloaded yet')
          : published
            ? i18n('Published ${published}, downloaded ${downloaded}', {
                published: time(published.lastModified),
                downloaded: time(downloaded),
              })
            : i18n('Downloaded ${downloaded}', {
                downloaded: time(downloaded),
              }),
      }
    }),
  )
  return [
    { key: 'source', name: i18n('Source'), value: download.name },
    {
      key: 'interval',
      name: i18n('Automatic checks'),
      value:
        download.interval === '168h' ? i18n('Every week') : i18n('Every day'),
    },
    {
      key: 'lastCheck',
      name: i18n('Last check'),
      value: check ? time(check.checked) : i18n('Not checked yet'),
    },
    {
      key: 'lastResult',
      name: i18n('Last check result'),
      value: !check
        ? i18n('Not checked yet')
        : check.error
          ? i18n('Failed: ${error}', { error: check.error })
          : i18n('Succeeded'),
    },
    ...files,
  ]
}
