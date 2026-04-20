import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { scanId, status } = body;

    if (!scanId) {
      return NextResponse.json(
        { ok: false, error: "scanId is required" },
        { status: 400 }
      );
    }

    if (!status) {
      return NextResponse.json(
        { ok: false, error: "status is required" },
        { status: 400 }
      );
    }

    if (status === "completed") {
      const notification = await prisma.notification.create({
        data: {
          type: "SCAN_COMPLETED",
          message: `Scan ${scanId} has been completed and is ready for clinic review.`,
          read: false,
        },
      });

      // Twilio/Telnyx stub simulation
      console.log("📲 [Twilio Stub] SMS notification sent to patient/clinic");

      return NextResponse.json({
        ok: true,
        message: "Notification created successfully and SMS simulated",
        notification,
      });
    }

    return NextResponse.json({
      ok: true,
      message: "No notification created because scan is not completed",
    });
  } catch (err) {
    console.error("Notification API Error:", err);
    return NextResponse.json(
      { ok: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}