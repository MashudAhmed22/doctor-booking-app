import axios, { AxiosInstance } from "axios";

const CALENDLY_API_BASE = "https://api.calendly.com";

export interface CalendlyUserResponse {
  resource: {
    uri: string;
    current_organization?: string;
  };
}

export interface CalendlyEventType {
  uri: string;
  name: string;
  duration: number;
}

export interface CalendlyCollectionResponse<T> {
  collection: T[];
}

export interface CalendlyAvailabilitySlot {
  start_time: string;
  end_time: string;
}

/**
 * Calendly API Service
 */
class CalendlyService {
  private client: AxiosInstance;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("Calendly API key is required");
    }

    this.client = axios.create({
      baseURL: CALENDLY_API_BASE,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });
  }

  /** Get current user info */
  async getCurrentUser(): Promise<CalendlyUserResponse> {
    try {
      const response = await this.client.get<CalendlyUserResponse>("/users/me");
      return response.data;
    } catch (error: any) {
      console.error(
        "Error fetching user:",
        error.response?.data || error.message
      );
      throw new Error("Failed to fetch Calendly user");
    }
  }

  /** Get user's event types */
  async getEventTypes(
    userUri: string
  ): Promise<CalendlyCollectionResponse<CalendlyEventType>> {
    try {
      const response = await this.client.get<
        CalendlyCollectionResponse<CalendlyEventType>
      >("/event_types", {
        params: { user: userUri },
      });

      return response.data;
    } catch (error: any) {
      console.error(
        "Error fetching event types:",
        error.response?.data || error.message
      );
      throw new Error("Failed to fetch event types");
    }
  }

  /** Get available time slots */
  // Get available time slots (Calendly v2 – correct)
  async getAvailability(
    eventTypeUri: string,
    startTime: string,
    endTime: string
  ) {
    try {
      const response = await this.client.get("/event_type_available_times", {
        params: {
          event_type: eventTypeUri,
          start_time: startTime,
          end_time: endTime,
        },
      });

      return response.data;
    } catch (error: any) {
      console.error(
        "Calendly Availability Error:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  /* Create a one-time scheduling link */
  async createSchedulingLink(
    eventTypeUri: string,
    maxEventCount = 1
  ): Promise<{ resource: { booking_url: string } }> {
    try {
      const response = await this.client.post<{
        resource: { booking_url: string };
      }>("/scheduling_links", {
        max_event_count: maxEventCount,
        owner: eventTypeUri,
        owner_type: "EventType",
      });

      return response.data;
    } catch (error: any) {
      console.error(
        "Error creating scheduling link:",
        error.response?.data || error.message
      );
      throw new Error("Failed to create scheduling link");
    }
  }

  /** Get scheduled events */
  async getScheduledEvents(
    userUri: string,
    status: "active" | "canceled" = "active"
  ): Promise<CalendlyCollectionResponse<any>> {
    try {
      const response = await this.client.get<CalendlyCollectionResponse<any>>(
        "/scheduled_events",
        {
          params: {
            user: userUri,
            status,
          },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error(
        "Error fetching scheduled events:",
        error.response?.data || error.message
      );
      throw new Error("Failed to fetch scheduled events");
    }
  }
}

export default CalendlyService;
