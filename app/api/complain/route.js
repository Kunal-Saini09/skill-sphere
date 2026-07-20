import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const dynamic = "force-dynamic";

const TARGET_EMAIL = "sainikunal621@gmail.com";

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

function getFromAddress() {
    const fromAddress = process.env.MAILTRAP_FROM || process.env.EMAIL_FROM;
    if (!fromAddress) {
        throw new Error(
            "Missing sender address. Set MAILTRAP_FROM or EMAIL_FROM to a verified sender domain in your environment."
        );
    }
    return fromAddress;
}

export async function POST(req) {
    try {
        const formData = await req.formData();

        const email = String(formData.get("email") || "").trim();
        const name = String(formData.get("name") || "").trim();
        const description = String(formData.get("description") || "").trim();
        const proof = formData.get("proof");

        if (!email || !name || !description || !proof) {
            return NextResponse.json(
                { error: "email, name, description, and proof file are required." },
                { status: 400 }
            );
        }

        if (typeof proof === "string") {
            return NextResponse.json({ error: "Invalid proof file." }, { status: 400 });
        }

        const proofArrayBuffer = await proof.arrayBuffer();
        const proofBuffer = Buffer.from(proofArrayBuffer);
        const proofFilename = proof.name || "proof";
        const proofContentType = proof.type || "application/octet-stream";

        const transport = getTransport();

        const from = getFromAddress();

        await transport.sendMail({
            from: `Complain <hello@kunal.studio>`,

            to: TARGET_EMAIL,

            subject: `Complain from ${name}`,
            text: [
                "You received a new complain.",
                "",
                `From: ${name} <${email}>`,
                "",
                "Complain description:",
                description,
            ].join("\n"),
            attachments: [
                {
                    filename: proofFilename,
                    content: proofBuffer,
                    contentType: proofContentType,
                },
            ],
            replyTo: email,
        });

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error("Complain email error:", err);
        return NextResponse.json(
            { error: "Failed to send complain." },
            { status: 500 }
        );
    }
}

