const GA_ENDPOINT = 'https://www.google-analytics.com/mp/collect'
const GA_DEBUG_ENDPOINT = 'https://www.google-analytics.com/debug/mp/collect'

// Get via https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events?client_type=gtag#recommended_parameters_for_reports
const MEASUREMENT_ID = 'G-MQZG4MZZBY'
const API_SECRET = 'P8NrFpDdRcqzOewIZs0_Tg'
const DEFAULT_ENGAGEMENT_TIME_MSEC = 100

// Duration of inactivity after which a new session is created
const SESSION_EXPIRATION_IN_MIN = 30

class Analytics {
  debug: boolean

  constructor(debug = false) {
    this.debug = debug

    console.log('Analytics initialized', { debug })
  }

  // Returns the client id, or creates a new one if one doesn't exist.
  // Stores client id in local storage to keep the same client id as long as
  // the extension is installed.
  async getOrCreateClientId(): Promise<string> {
    const data = await chrome.storage.local.get('clientId')

    let clientId
    if (!Object.prototype.hasOwnProperty.call(data, 'clientId')) {
      // Generate a unique client ID, the actual value is not relevant
      clientId = self.crypto.randomUUID()
      await chrome.storage.local.set({ clientId })
    }

    return data.clientId
  }

  // Returns the current session id, or creates a new one if one doesn't exist or
  // the previous one has expired.
  async getOrCreateSessionId(): Promise<string> {
    // Use storage.session because it is only in memory
    const lsData = await chrome.storage.session.get('sessionData')
    const currentTimeInMs = Date.now()

    console.log('Current time in ms:', currentTimeInMs)
    console.log('Session data:', lsData)

    // Check if session exists and is still valid
    if (Object.prototype.hasOwnProperty.call(lsData, 'sessionData')) {
      let sessionData = lsData.sessionData
      // Calculate how long ago the session was last updated
      const durationInMin = (currentTimeInMs - sessionData.timestamp) / 60000
      // Check if last update lays past the session expiration threshold
      if (durationInMin > SESSION_EXPIRATION_IN_MIN) {
        // Clear old session id to start a new session
        sessionData = null
      } else {
        // Update timestamp to keep session alive
        sessionData.timestamp = currentTimeInMs
        await chrome.storage.session.set({ sessionData })
      }
    }

    if (!Object.prototype.hasOwnProperty.call(lsData, 'sessionData')) {
      // Create and store a new session
      const sessionData = {
        session_id: currentTimeInMs.toString(),
        timestamp: currentTimeInMs.toString()
      }
      await chrome.storage.session.set({ sessionData })
    }

    return lsData.sessionData.session_id
  }

  // Fires an event with optional params. Event names must only include letters and underscores.
  async fireEvent(
    name: string,
    params: Record<string, unknown> = {}
  ): Promise<void> {
    // Configure session id and engagement time if not present, for more details see:
    // https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events?client_type=gtag#recommended_parameters_for_reports
    if (!Object.prototype.hasOwnProperty.call(params, 'session_id')) {
      params.session_id = await this.getOrCreateSessionId()
    }
    if (!Object.prototype.hasOwnProperty.call(params, 'engagement_time_msec')) {
      params.engagement_time_msec = DEFAULT_ENGAGEMENT_TIME_MSEC
    }

    try {
      const response = await fetch(
        `${
          this.debug ? GA_DEBUG_ENDPOINT : GA_ENDPOINT
        }?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,
        {
          method: 'POST',
          body: JSON.stringify({
            client_id: await this.getOrCreateClientId(),
            events: [
              {
                name,
                params
              }
            ]
          })
        }
      )
      if (!this.debug) {
        return
      }
      console.log(await response.text())
    } catch (e) {
      console.error('Google Analytics request failed with an exception', e)
    }
  }

  // Fire a page view event.
  async firePageViewEvent(
    pageTitle: string,
    pageLocation: string,
    additionalParams = {}
  ): Promise<void> {
    await this.fireEvent('page_view', {
      page_title: pageTitle,
      page_location: pageLocation,
      ...additionalParams
    })
  }

  // Fire an error event.
  async fireErrorEvent(error: Error, additionalParams = {}): Promise<void> {
    // Note: 'error' is a reserved event name and cannot be used
    // see https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference?client_type=gtag#reserved_names
    await this.fireEvent('extension_error', {
      ...error,
      ...additionalParams
    })
  }

  onlyLogError = (error: Error): void => {
    console.error('Analytics error:', error)
  }
}

export default new Analytics()
