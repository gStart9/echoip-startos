import { stat } from 'node:fs/promises'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  dataDir,
  dataMount,
  downloads,
  geoupdateEnv,
  readCheck,
  uiPort,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  const settings = await storeJson
    .read((s) => ({
      source: s.source,
      maxmindAccountId: s.maxmindAccountId,
      maxmindLicenseKey: s.maxmindLicenseKey,
      ipinfoToken: s.ipinfoToken,
      ip2locationToken: s.ip2locationToken,
      noMap: s.noMap,
    }))
    .const(effects)
  const source = settings?.source ?? 'dbip'
  const download = source === 'none' ? null : downloads[source]

  const image = (name: string, readonly: boolean) =>
    sdk.SubContainer.of(
      effects,
      { imageId: 'echoip' },
      dataMount(readonly),
      name,
    )

  const daemons = sdk.Daemons.of(effects).addDaemon('echoip', {
    subcontainer: image('echoip', true),
    exec: {
      // The StartOS proxy replaces any client-sent X-Forwarded-For header.
      command: [
        '/opt/echoip/echoip',
        '-l',
        `:${uiPort}`,
        '-t',
        '/opt/echoip/html',
        '-H',
        'X-Forwarded-For',
        '-L',
        ...(settings?.noMap === false ? [] : ['-n']),
        ...(download ? [...download.flags, '-R', '1m'] : []),
      ],
    },
    ready: {
      display: i18n('Web Interface'),
      fn: () =>
        sdk.healthCheck.checkPortListening(effects, uiPort, {
          successMessage: i18n('The web interface is ready'),
          errorMessage: i18n('The web interface is not ready'),
        }),
    },
    requires: [],
  })

  if (!download) return daemons

  return daemons.addDaemon('geoupdate', {
    subcontainer: image('geoupdate', false),
    exec: {
      command: [
        '/opt/echoip/echoip-geoupdate',
        '-source',
        source,
        '-dir',
        dataDir,
        '-interval',
        download.interval,
      ],
      env: geoupdateEnv(settings ?? {}),
    },
    ready: {
      display: i18n('Location Data'),
      fn: async () => {
        const present = await Promise.all(
          download.files.map((f) =>
            stat(sdk.volumes.main.subpath(f)).then(
              () => true,
              () => false,
            ),
          ),
        )
        const error = (await readCheck(source))?.error
        if (present.every(Boolean))
          return {
            result: 'success',
            message: error
              ? i18n(
                  'The location data is loaded, but the last check for updates failed: ${error}',
                  { error },
                )
              : i18n('The location data is loaded'),
          }
        return error
          ? {
              result: 'failure',
              message: i18n('The download failed: ${error}', { error }),
            }
          : {
              result: 'loading',
              message: i18n('Downloading the location data'),
            }
      },
    },
    requires: [],
  })
})
