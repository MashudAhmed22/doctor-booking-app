import { NextResponse } from 'next/server';
import CalendlyService from '@/lib/calendly';

export async function POST(req: Request) {
  try {
    const { eventTypeUri } = await req.json();

    if (!eventTypeUri) {
      return NextResponse.json({ success: false, error: 'Missing event type' }, { status: 400 });
    }

    const calendly = new CalendlyService(process.env.CALENDLY_API_KEY!);

    const link = await calendly.createSchedulingLink(eventTypeUri);

    return NextResponse.json({
      success: true,
      data: {
        bookingUrl: link.resource.booking_url
      }
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
