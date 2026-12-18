export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Web Interface': 0,
  'The web interface is ready': 1,
  'The web interface is not ready': 2,
  // interfaces.ts
  'Web UI': 3,
  'Shows each visitor the public IP address that their request came from. The /ip path returns the address alone, as plain text.': 4,
  // main.ts
  'Location Data': 5,
  'The location data is loaded': 6,
  'Downloading the location data': 7,
  // actions/locationData.ts
  'Location Data Source': 30,
  'Choose a database for showing the approximate location and network owner of each IP address.': 8,
  Source: 9,
  'The database that echoip looks up locations and network owners in. echoip downloads the database and keeps checking for new releases. Every source still shows the IP address.': 10,
  None: 11,
  'IPFire Location (country and network owner, no account)': 12,
  'DB-IP Lite (city and network owner, no account)': 13,
  'MaxMind GeoLite2 (city and network owner)': 14,
  'Account ID': 15,
  'The account ID of a free MaxMind account.': 16,
  'License key': 17,
  'A license key that the MaxMind account created.': 18,
  'IPinfo Lite (country and network owner)': 19,
  Token: 20,
  'The access token of a free IPinfo account.': 21,
  'IP2Location LITE (city)': 22,
  'The download token of a free IP2Location LITE account.': 23,
  'Hide the map': 24,
  "Show a visitor's coordinates as text instead of an OpenStreetMap map. The map sends the visitor's approximate location to openstreetmap.org.": 25,
  // main.ts
  'The location data is loaded, but the last check for updates failed: ${error}': 26,
  'The download failed: ${error}': 27,
  // actions/locationDataStatus.ts
  'Location Data Status': 28,
  'Show when the location data was last checked for updates, whether that check succeeded, and when each database was published and downloaded. Submit checks the chosen source for a new release now. Only the chosen source is contacted.': 29,
  'Show when the location data was last checked for updates, whether that check succeeded, and when each database was published and downloaded. IP2Location limits how often a free account may download, so the service checks it once a week, and Submit only refreshes this status.': 31,
  'This value is read-only': 32,
  'The check finished.': 33,
  'The check failed. The last check result below shows why.': 34,
  'Update now': 46,
  'Select Submit to update ${name} now.': 47,
  'Select Submit to refresh this status.': 48,
  'Refresh now': 49,
  // utils.ts
  'Not downloaded yet': 35,
  'Published ${published}, downloaded ${downloaded}': 36,
  'Downloaded ${downloaded}': 37,
  'Automatic checks': 38,
  'Every week': 39,
  'Every day': 40,
  'Last check': 41,
  'Not checked yet': 42,
  'Last check result': 43,
  'Failed: ${error}': 44,
  Succeeded: 45,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
