import { sdk } from '../sdk'
import { locationData } from './locationData'
import { locationDataStatus } from './locationDataStatus'

export const actions = sdk.Actions.of()
  .addAction(locationData)
  .addAction(locationDataStatus)
