import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  dataDir,
  dataMount,
  downloads,
  geoupdateEnv,
  statusLines,
} from '../utils'

const { InputSpec, Value } = sdk

export const locationDataStatus = sdk.Action.withInput(
  'location-data-status',
  async ({ effects }) => {
    const source = await storeJson.read((s) => s.source).const(effects)
    return {
      name: i18n('Location Data Status'),
      description:
        source === 'ip2location'
          ? i18n(
              'Show when the location data was last checked for updates, whether that check succeeded, and when each database was published and downloaded. IP2Location limits how often a free account may download, so the service checks it once a week, and Submit only refreshes this status.',
            )
          : i18n(
              'Show when the location data was last checked for updates, whether that check succeeded, and when each database was published and downloaded. Submit checks the chosen source for a new release now. Only the chosen source is contacted.',
            ),
      warning: null,
      allowedStatuses: 'any',
      group: null,
      visibility: source === 'none' ? 'hidden' : 'enabled',
    }
  },
  async () => {
    const source = await storeJson.read((s) => s.source).once()
    if (!source || source === 'none') return InputSpec.of({})
    const lines = [
      ...(await statusLines(source)),
      source === 'ip2location'
        ? {
            key: 'submit',
            name: i18n('Refresh now'),
            value: i18n('Select Submit to refresh this status.'),
          }
        : {
            key: 'submit',
            name: i18n('Update now'),
            value: i18n('Select Submit to update ${name} now.', {
              name: downloads[source].name,
            }),
          },
    ]
    return InputSpec.of(
      Object.fromEntries(
        lines.map(({ key, name, value }) => [
          key,
          Value.dynamicText(async () => ({
            name,
            default: value,
            required: false,
            disabled: i18n('This value is read-only'),
          })),
        ]),
      ),
    )
  },
  async () => null,
  async ({ effects }) => {
    const store = await storeJson.read().once()
    if (!store || store.source === 'none') return null
    const checked =
      store.source !== 'ip2location' &&
      (await sdk.SubContainer.withTemp(
        effects,
        { imageId: 'echoip' },
        dataMount(false),
        'check-location-data',
        (sub) =>
          sub.exec(
            [
              '/opt/echoip/echoip-geoupdate',
              '-source',
              store.source,
              '-dir',
              dataDir,
            ],
            { env: geoupdateEnv(store), timeout: null },
          ),
      ))
    return {
      version: '1',
      title: i18n('Location Data Status'),
      message: !checked
        ? null
        : checked.exitCode === 0
          ? i18n('The check finished.')
          : i18n('The check failed. The last check result below shows why.'),
      result: {
        type: 'group',
        value: (await statusLines(store.source)).map(({ name, value }) => ({
          type: 'single',
          name,
          description: null,
          value,
          copyable: false,
          qr: false,
          masked: false,
          launchable: false,
        })),
      },
    }
  },
)
