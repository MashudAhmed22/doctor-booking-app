"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Calendar, Clock, AlertCircle } from "lucide-react";

/* ------------------ Types ------------------ */

type AppointmentType = "general" | "followup" | "physical" | "specialist";

type ConversationPhase =
  | "greeting"
  | "slot_recommendation"
  | "collect_info"
  | "confirmation"
  | "completed";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Slot {
  start_time?: string;
  datetime?: string;
}

interface PatientInfo {
  name?: string;
  phone?: string;
  email?: string;
  reason?: string;
}

interface ConversationState {
  phase: ConversationPhase;
  appointmentType: AppointmentType | null;
  selectedSlot: Slot | null;
  patientInfo: PatientInfo;
  eventTypeUri: string | null;
}

/* ------------------ Constants ------------------ */

const APPOINTMENT_TYPES: Record<
  AppointmentType,
  { name: string; duration: number; color: string }
> = {
  general: { name: "General Consultation", duration: 30, color: "bg-blue-500" },
  followup: { name: "Follow-up", duration: 15, color: "bg-green-500" },
  physical: { name: "Physical Exam", duration: 45, color: "bg-purple-500" },
  specialist: {
    name: "Specialist Consultation",
    duration: 60,
    color: "bg-red-500",
  },
};

/* ------------------ Component ------------------ */

export default function BookingChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm here to help you book an appointment with the doctor. What brings you in today?",
    },
  ]);

  const [input, setInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [conversationState, setConversationState] = useState<ConversationState>(
    {
      phase: "greeting",
      appointmentType: null,
      selectedSlot: null,
      patientInfo: {},
      eventTypeUri: null,
    }
  );

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  /* ------------------ Effects ------------------ */

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ------------------ Helpers ------------------ */

  const detectAppointmentType = (text: string): AppointmentType => {
    const lower = text.toLowerCase();
    if (lower.includes("follow")) return "followup";
    if (lower.includes("physical") || lower.includes("exam")) return "physical";
    if (lower.includes("specialist")) return "specialist";
    return "general";
  };

  const formatSlotDisplay = (slot: Slot): string => {
    const date = new Date(slot.start_time || slot.datetime || "");
    return date.toLocaleString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const fetchAvailableSlots = async (appointmentType: AppointmentType) => {
    const start = new Date(Date.now() + 5 * 60 * 1000); // +5 minutes
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000); // max 7 days

    const startDate = start.toISOString();
    const endDate = end.toISOString();

    const res = await fetch("/api/calendly/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appointmentType, startDate, endDate }),
    });

    const data = await res.json();

    if (!data.success) throw new Error(data.error);

    setAvailableSlots(data.data.slots.slice(0, 5));

    return data.data;
  };

  /* ------------------ Message Handler ------------------ */

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((p) => [...p, { role: "user", content: userMessage }]);
    setIsLoading(true);
    setError(null);

    try {
      let response = "";
      const newState = { ...conversationState };

      if (newState.phase === "greeting") {
        const type = detectAppointmentType(userMessage);
        newState.appointmentType = type;

        const data = await fetchAvailableSlots(type);
        newState.phase = "slot_recommendation";
        newState.eventTypeUri = data.eventType.uri;

        response = `I found these available slots:\n\n`;
        data.slots.slice(0, 5).forEach((s: Slot, i: number) => {
          response += `${i + 1}. ${formatSlotDisplay(s)}\n`;
        });
        response += "\nChoose a slot by number.";
      } else if (newState.phase === "slot_recommendation") {
        const idx = Number(userMessage) - 1;
        if (availableSlots[idx]) {
          newState.selectedSlot = availableSlots[idx];
          newState.phase = "collect_info";
          response = `Great choice! What's your full name?`;
        } else {
          response = `Please select a valid slot number.`;
        }
      } else if (newState.phase === "collect_info") {
        const info = newState.patientInfo;
        if (!info.name) {
          info.name = userMessage;
          response = "Your phone number?";
        } else if (!info.phone) {
          info.phone = userMessage;
          response = "Your email address?";
        } else if (!info.email) {
          info.email = userMessage;
          response = "Reason for visit?";
        } else {
          info.reason = userMessage;
          newState.phase = "confirmation";
          response = `Please confirm your booking. Type "confirm".`;
        }
      } else if (newState.phase === "confirmation") {
        if (userMessage.toLowerCase().includes("confirm")) {
          if (!newState.eventTypeUri) {
            throw new Error("Missing event type for booking");
          }

          const res = await fetch("/api/calendly/book", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventTypeUri: newState.eventTypeUri,
            }),
          });

          const data = await res.json();

          if (!data.success) throw new Error(data.error);

          newState.phase = "completed";

          response =
            `✅ Appointment confirmed!\n\n` +
            `Please complete booking here:\n${data.data.bookingUrl}`;
        } else {
          response = `Please type "confirm" to complete booking.`;
        }
      }

      setConversationState(newState);
      setMessages((p) => [...p, { role: "assistant", content: response }]);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  /* ------------------ UI ------------------ */

  return (
    <div className="flex flex-col h-screen bg-blue-50">
      <div className="bg-white shadow p-4 flex items-center gap-2">
        <Calendar />
        <h1 className="font-bold">Doctor Appointment Booking</h1>
      </div>

      {error && (
        <div className="bg-red-100 p-2 text-red-700 flex gap-2">
          <AlertCircle /> {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "text-right" : "text-left"}
          >
            <div className="inline-block bg-white p-3 rounded shadow">
              {m.content}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white flex gap-2">
        <input
          className="flex-1 border p-2 rounded"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
        />
        <button
          onClick={handleSendMessage}
          className="bg-blue-600 text-white px-4 rounded"
        >
          <Send />
        </button>
      </div>
    </div>
  );
}
