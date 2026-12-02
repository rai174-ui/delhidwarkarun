import { NextResponse } from "next/server";
import { sendRegistrationConfirmationEmail } from "../../../../lib/emailService";
import { StoredRegistration } from "../../../../lib/registrationStore";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleTestEmail(request);
}

export async function POST(request: Request) {
  return handleTestEmail(request);
}

async function handleTestEmail(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let passcode = searchParams.get("passcode") || "";
    let to = (searchParams.get("to") || "").trim();

    if (request.method === "POST") {
      try {
        const body = await request.json();
        if (body.passcode) passcode = body.passcode;
        if (body.to) to = String(body.to).trim();
      } catch {}
    }

    const expectedPasscode = process.env.ADMIN_PASSCODE || "DDR2027ADMIN";
    if (passcode !== expectedPasscode) {
      return NextResponse.json(
        { error: "Invalid Admin Passcode." },
        { status: 401 }
      );
    }

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json(
        { error: "Provide a valid recipient email via ?to=user@example.com" },
        { status: 400 }
      );
    }

    const testRecord: StoredRegistration = {
      id: `test_${Date.now()}`,
      bib: "0426-TEST",
      registrationNumber: "0426-TEST",
      registeredAt: new Date().toISOString(),
      fullName: "Test Runner",
      email: to,
      mobile: "+91 99999 99999",
      dob: "1990-01-01",
      gender: "Male",
      bloodGroup: "O+",
      tshirtSize: "L",
      emergencyName: "Emergency Contact",
      emergencyPhone: "+91 99999 99998",
      categoryId: "10.5k",
      categoryName: "10.5 KM Challenge",
      distance: "10.5 KM",
      startTime: "06:00 AM",
      originalFee: 2000,
      discountAmount: 1000,
      amountPaid: 1000,
      couponCode: "DDR50",
      paymentId: "pay_TEST_EMAIL_CHECK",
      orderId: "order_TEST_EMAIL_CHECK",
      paymentMode: "test",
      paymentStatus: "PAID",
    };

    const emailResult = await sendRegistrationConfirmationEmail(testRecord, {
      skipOrganizer: true,
    });

    return NextResponse.json(
      {
        success: emailResult.sent,
        to,
        emailDiagnostics: emailResult,
        envCheck: {
          resendConfigured: Boolean(process.env.RESEND_API_KEY),
          resendFromConfigured:
            process.env.RESEND_FROM || "(default: noreply@delhidwarkarun.com)",
          smtpConfigured: Boolean(
            process.env.SMTP_HOST &&
              process.env.SMTP_USER &&
              process.env.SMTP_PASS
          ),
          smtpHostConfigured: process.env.SMTP_HOST || null,
        },
      },
      { status: emailResult.sent ? 200 : 502 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to send test email." },
      { status: 500 }
    );
  }
}
