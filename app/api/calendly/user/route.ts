
import { NextResponse } from "next/server";
import CalendlyService from "@/lib/calendly";
import { getEnv } from "@/lib/env";

export async function GET() {
  try {
    const calendly = new CalendlyService(getEnv("CALENDLY_API_KEY"));
    const user = await calendly.getCurrentUser();

    return NextResponse.json({
      success: true,
      data: user,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
