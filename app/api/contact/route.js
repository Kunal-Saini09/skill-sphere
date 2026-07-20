import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import nodemailer from "nodemailer";

export const dynamic = "force-dynamic";

const TARGET_EMAIL = "sainikunal621@gmail.com";

function getFromAddress() {
    const fromAddress = process.env.MAILTRAP_FROM || process.env.EMAIL_FROM;
    if (!fromAddress) {
        throw new Error(
            "Missing sender address. Set MAILTRAP_FROM or EMAIL_FROM to a verified sender in your env."
        );
    }
    return fromAddress;
}

function getTransport() {
    return nodemailer.createTransport({
        host: process.env.MAILTRAP_HOST || process.env.EMAIL_HOST || "live.smtp.mailtrap.io",
        port: Number(process.env.MAILTRAP_PORT || process.env.EMAIL_PORT || 587),
        auth: {
            user: process.env.MAILTRAP_USER || process.env.EMAIL_USER || "api",
            pass:
                process.env.MAILTRAP_PASSWORD ||
                process.env.MAILTRIP_TOKEN ||
                process.env.EMAIL_PASS,
        },
    });
}

export async function POST(req) {
    // (optional) ensure env/db available
    await dbConnect().catch(() => { });

    try {
        // Contact form is submitted as multipart/form-data by the browser.
        const formData = await req.formData().catch(() => null);
        const body = formData
            ? Object.fromEntries(formData.entries())
            : await req.json().catch(() => ({}));

        const name = typeof body?.name === "string" ? body.name.trim() : "";
        const email = typeof body?.email === "string" ? body.email.trim() : "";
        const message = typeof body?.message === "string" ? body.message.trim() : "";

        // If form field names don't match, body will be empty.
        if (!name || !email || !message) {
            return NextResponse.json(
                {
                    error: "name, email, and message are required.",
                    receivedKeys: body ? Object.keys(body) : [],
                },
                { status: 400 }
            );
        }

        const transport = getTransport();

        // Mail format requested:
        // from of mailtrap will be "Form <hello@kunal.studio>" and to will be sainikunal621@gmail.com
        const from = getFromAddress();
        const subject = `Contact form submission from ${name}`;
        const text = [
            "You received a new contact form submission.",
            "",
            `From: ${name} <${email}>`,
            "",
            "Message:",
            message,
        ].join("\n");

        await transport.sendMail({
            from: `Form <hello@kunal.studio>`,
            to: TARGET_EMAIL,
            subject,
            text,
        });

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error("Contact email error:", err);
        return NextResponse.json(
            { error: "Failed to send message." },
            { status: 500 }
        );
    }
}


