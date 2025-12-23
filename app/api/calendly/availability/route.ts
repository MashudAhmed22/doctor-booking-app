import { NextResponse } from 'next/server';
import CalendlyService from '@/lib/calendly';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.CALENDLY_API_KEY;
    console.log('🔑 API KEY EXISTS:', !!apiKey);
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'Calendly API key missing' },
        { status: 500 }
      );
    }

    const { appointmentType, startDate, endDate } = await req.json();

    const calendly = new CalendlyService(apiKey);

    const user = await calendly.getCurrentUser();
    const eventTypes = await calendly.getEventTypes(user.resource.uri);

    const durations: Record<string, number> = {
      general: 30,
      followup: 15,
      physical: 45,
      specialist: 60
    };

    const targetDuration = durations[appointmentType];

    const eventType = eventTypes.collection.find(
      (et: any) => et.duration === targetDuration
    );

    if (!eventType) {
      return NextResponse.json(
        { success: false, error: 'Event type not found' },
        { status: 404 }
      );
    }

    const availability = await calendly.getAvailability(
      eventType.uri,
      startDate,
      endDate
    );

    return NextResponse.json({
      success: true,
      data: {
        slots: availability.collection,
        eventType
      }
    });

  } catch (error: any) {
    console.error('Calendly availability error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
