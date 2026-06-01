const GA_ENDPOINT = 'https://www.google-analytics.com/mp/collect'
const GA_DEBUG_ENDPOINT = 'https://www.google-analytics.com/debug/mp/collect'

// Get via https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events?client_type=gtag#recommended_parameters_for_reports
const MEASUREMENT_ID = 'G-MQZG4MZZBY'
const API_SECRET = 'P8NrFpDdRcqzOewIZs0_Tg'

// Default engagement time in milliseconds
// This is the minimum engagement time that should be sent with every event
const DEFAULT_ENGAGEMENT_TIME_MSEC = 100

// Duration of inactivity after which a new session is created
const SESSION_EXPIRATION_IN_MIN = 30

type SessionData = {
  session_id: string
  timestamp: number
}

type StorageData = {
  clientId?: string
  sessionData?: SessionData
}

type EventParams = {
  session_id?: string
  engagement_time_msec?: number
  [key: string]: any
}

type GAEvent = {
  name: string
  params: EventParams
}

type GAPayload = {
  client_id: string
  events: GAEvent[]
}

type GADebugResponse = {
  validationMessages?: Array<{
    fieldPath?: string
    description?: string
    validationCode?: string
  }>
}

type ErrorEventParams = {
  error_message?: string
  error_code?: string
  error_stack?: string
  [key: string]: any
}

type AnalyticsConfig = {
  debug?: boolean
  debugView?: boolean
  measurementId?: string
  apiSecret?: string
}

type Either<L, R> = L | R

class Analytics {
  private debug: boolean
  private debugView: boolean
  private readonly measurementId: string
  private readonly apiSecret: string

  constructor(config: AnalyticsConfig = {}) {
    this.debug = config.debug ?? false
    this.debugView = config.debugView ?? false
    this.measurementId = config.measurementId ?? MEASUREMENT_ID
    this.apiSecret = config.apiSecret ?? API_SECRET
  }

  /**
   * Enable or disable debug mode
   */
  setDebug(enabled: boolean): void {
    this.debug = enabled
  }

  /**
   * Enable or disable debug view mode
   * Note: Debug view requires debug mode to be enabled
   */
  setDebugView(enabled: boolean): void {
    this.debugView = enabled
    if (enabled && !this.debug) {
      console.warn('Enabling debug view also enables debug mode.')
      this.debug = true
    }
  }

  /**
   * Returns the client id, or creates a new one if one doesn't exist.
   * Stores client id in local storage to keep the same client id as long as
   * the extension is installed.
   */
  async getOrCreateClientId(): Promise<string> {
    const { clientId }: StorageData = await chrome.storage.local.get('clientId')
    if (clientId === undefined || clientId === null || clientId === '') {
      // Generate a unique client ID, the actual value is not relevant
      const newClientId = self.crypto.randomUUID()
      await chrome.storage.local.set({ clientId: newClientId })
      return newClientId
    }

    return clientId
  }

  /**
   * Returns the current session id, or creates a new one if one doesn't exist or
   * the previous one has expired.
   */
  async getOrCreateSessionId(): Promise<string> {
    // Use storage.session because it is only in memory
    const storageData: StorageData = await chrome.storage.session.get({
      sessionData: undefined
    })
    const currentTimeInMs = Date.now()

    let sessionData: SessionData | undefined
    if ('sessionData' in storageData) {
      sessionData = storageData.sessionData
    }

    // Check if session exists and is still valid
    if (
      sessionData !== undefined &&
      sessionData !== null &&
      'timestamp' in sessionData &&
      sessionData.timestamp !== undefined &&
      sessionData.timestamp !== null
    ) {
      // Calculate how long ago the session was last updated
      const durationInMin = (currentTimeInMs - sessionData.timestamp) / 60000
      // Check if last update lays past the session expiration threshold
      if (durationInMin > SESSION_EXPIRATION_IN_MIN) {
        // Clear old session id to start a new session
        sessionData = undefined
      } else {
        // Update timestamp to keep session alive
        sessionData.timestamp = currentTimeInMs
        await chrome.storage.session.set({ sessionData })
      }
    }

    if (sessionData === undefined || sessionData === null) {
      // Create and store a new session
      sessionData = {
        session_id: currentTimeInMs.toString(),
        timestamp: currentTimeInMs
      }
      await chrome.storage.session.set({ sessionData })
    }

    return sessionData.session_id
  }

  /**
   * Builds the appropriate endpoint URL based on debug and debug view settings
   */
  private buildEndpointUrl(): string {
    const baseUrl = this.debug ? GA_DEBUG_ENDPOINT : GA_ENDPOINT
    const params = new URLSearchParams({
      measurement_id: this.measurementId,
      api_secret: this.apiSecret
    })

    return `${baseUrl}?${params.toString()}`
  }

  /**
   * Logs debug information based on current debug settings
   */
  private logDebugInfo(
    eventName: string,
    params: EventParams,
    response?: Response,
    responseData?: any
  ): void {
    if (!this.debug) return

    console.group(`📊 GA4 Event: ${eventName}`)
    console.log('📋 Parameters:', params)
    console.log('🔧 Debug Mode:', this.debug)
    console.log('👀 Debug View:', this.debugView)

    if (response !== undefined && response !== null) {
      console.log('📡 Response Status:', response.status, response.statusText)
    }

    if (responseData !== undefined && responseData !== null) {
      if (
        responseData.validationMessages !== undefined &&
        responseData.validationMessages !== null &&
        responseData.validationMessages.length > 0
      ) {
        console.warn('⚠️ Validation Messages:', responseData.validationMessages)
      } else {
        console.log('✅ Event validated successfully')
      }
    }

    console.groupEnd()
  }

  /**
   * Fires an event with optional params. Event names must only include letters and underscores.
   */
  async fireEvent(
    name: string,
    params: EventParams = {}
  ): Promise<Either<void, GADebugResponse | undefined>> {
    // Configure session id and engagement time if not present, for more details see:
    // https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events?client_type=gtag#recommended_parameters_for_reports
    if (params.session_id === undefined || params.session_id === null) {
      params.session_id = await this.getOrCreateSessionId()
    }
    if (
      params.engagement_time_msec === undefined ||
      params.engagement_time_msec === null
    ) {
      params.engagement_time_msec = DEFAULT_ENGAGEMENT_TIME_MSEC
    }
    if (this.debugView) {
      params.engagement_time_msec = 1200 // Disable engagement time in debug view
      params.debug_mode = true // Enable debug mode for debug view
    }

    const payload: GAPayload = {
      client_id: await this.getOrCreateClientId(),
      events: [
        {
          name,
          params
        }
      ]
    }

    try {
      const response = await fetch(this.buildEndpointUrl(), {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      let responseData: GADebugResponse | undefined

      if (this.debug) {
        try {
          const responseText = await response.text()
          if (
            responseText !== undefined &&
            responseText !== null &&
            responseText !== ''
          ) {
            responseData = JSON.parse(responseText) as GADebugResponse
          }
        } catch (parseError) {
          console.warn('Failed to parse debug response:', parseError)
        }
      }

      this.logDebugInfo(name, params, response, responseData)

      if (!response.ok) {
        throw new Error(
          `GA4 request failed with status: ${response.status} ${response.statusText}`
        )
      }

      return responseData
    } catch (error) {
      console.error('Google Analytics request failed with an exception', error)
      if (this.debug) {
        console.error('Event details:', { name, params })
      }
      throw error
    }
  }

  /**
   * Fire a page view event.
   */
  async firePageViewEvent(
    pageTitle: string,
    pageLocation: string,
    additionalParams: EventParams = {}
  ): Promise<Either<void, GADebugResponse | undefined>> {
    return await this.fireEvent('page_view', {
      page_title: pageTitle,
      page_location: pageLocation,
      ...additionalParams
    })
  }

  /**
   * Fire an error event.
   */
  async fireErrorEvent(
    error: Error | ErrorEventParams,
    additionalParams: EventParams = {}
  ): Promise<Either<void, GADebugResponse | undefined>> {
    let errorParams: ErrorEventParams = {}

    if (error instanceof Error) {
      errorParams = {
        error_message: error.message,
        error_code: error.name,
        error_stack: error.stack
      }
    } else {
      errorParams = error
    }

    // Note: 'error' is a reserved event name and cannot be used
    // see https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference?client_type=gtag#reserved_names
    return await this.fireEvent('extension_error', {
      ...errorParams,
      ...additionalParams
    })
  }

  /**
   * Fire a custom conversion event
   */
  async fireConversionEvent(
    eventName: string,
    value?: number,
    currency: string = 'USD',
    additionalParams: EventParams = {}
  ): Promise<Either<void, GADebugResponse | undefined>> {
    const params: EventParams = { ...additionalParams }

    if (value !== undefined) {
      params.value = value
      params.currency = currency
    }

    return await this.fireEvent(eventName, params)
  }

  /**
   * Fire a user engagement event
   */
  async fireEngagementEvent(
    engagementTimeMs: number,
    additionalParams: EventParams = {}
  ): Promise<Either<void, GADebugResponse | undefined>> {
    return await this.fireEvent('user_engagement', {
      engagement_time_msec: engagementTimeMs,
      ...additionalParams
    })
  }

  /**
   * Batch fire multiple events
   */
  async fireEvents(
    events: Array<{ name: string; params?: EventParams }>
  ): Promise<void> {
    const sessionId = await this.getOrCreateSessionId()

    // Process events in parallel
    const promises = events.map(
      async event =>
        await this.fireEvent(event.name, {
          session_id: sessionId,
          ...event.params
        })
    )

    try {
      await Promise.all(promises)
    } catch (error) {
      console.error('Failed to send batch events:', error)
      throw error
    }
  }
}

const analytics = new Analytics({ debug: false, debugView: true })
export default analytics
