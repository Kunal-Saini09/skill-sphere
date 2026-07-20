import nodemailer from "nodemailer";


const transport = nodemailer.createTransport({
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



function getFromAddress() {
    const fromAddress = process.env.MAILTRAP_FROM || process.env.EMAIL_FROM;

    if (!fromAddress) {
        throw new Error(
            "Missing sender address. Set MAILTRAP_FROM or EMAIL_FROM to a verified sender domain in your environment."
        );
    }

    return fromAddress;
}


export async function sendVerificationEmail(to, token) {
    const url = `${process.env.APP_BASE_URL}/api/auth/verify-email?token=${token}`;

    try {
        transport.sendMail({
            from: getFromAddress(),
            to,
            subject: "Verify your email address",
            text: `Welcome! Please verify your email address by visiting this link: ${url}\n\nThis link expires in 24 hours.`,
        }, (error, info) => {
            if (error) {
                return console.log(error);
            }
            console.log("Message sent: %s", info.messageId);
        });

        return { sent: true };
    } catch (error) {
        console.error("Failed to send verification email:", error);
        return { sent: false, error };
    }
}

export async function sendPasswordResetEmail(to, token) {
    const url = `${process.env.APP_BASE_URL}/reset-password/${token}`;

    try {
        const info = await transport.sendMail({
            from: getFromAddress(),
            to,
            subject: "Reset your password",
            text: `You requested a password reset. Use this link to set a new password: ${url}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
        });
        console.log("Password reset email sent: %s", info.messageId);
        return { sent: true };
    } catch (error) {
        console.error("Failed to send password reset email:", error);
        return { sent: false, error };
    }
}

export async function sendTwoFactorCodeEmail(to, code) {
    try {
        transport.sendMail({
            from: getFromAddress(),
            to,
            subject: "Your login verification code",
            text: `Your verification code is ${code}. It expires in 10 minutes. If you did not try to sign in, you can ignore this email.`,
        }, (error, info) => {
            if (error) {
                return console.log(error);
            }
            console.log("Message sent: %s", info.messageId);
        });

        return { sent: true };
    } catch (error) {
        console.error("Failed to send two-factor email:", error);
        return { sent: false, error };
    }
}
