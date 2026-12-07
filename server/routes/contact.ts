import type { RequestHandler } from "express";
import { z } from "zod";

const contactSchema = z.object({
  userName: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .refine((value) => !/[\r\n]/.test(value)),
  email: z.string().trim().max(254).email(),
  comments: z.string().trim().min(1).max(10000),
  projectName: z.string().trim().max(200).optional(),
  institution: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
});

/** Per-instance abuse protection; production also needs gateway-level limits. */
export function createContactHandler(): RequestHandler {
  const attempts = new Map<string, { count: number; expiresAt: number }>();
  const windowMs = 60_000;
  const maxTrackedClients = 1000;

  return async (req, res) => {
    const contentType = req.is([
      "application/json",
      "application/x-www-form-urlencoded",
    ]);
    if (!contentType) {
      res.status(415).json({
        error: "Use JSON or form-encoded contact data",
        code: "UNSUPPORTED_MEDIA_TYPE",
      });
      return;
    }

    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          "Invalid contact fields: provide a name, valid email and message within the allowed lengths",
        code: "INVALID_CONTACT",
      });
      return;
    }

    // Memory-only storage and unimplemented SMTP must not masquerade as delivery.
    // The recipient is deployment configuration, never a default baked into
    // source: an unconfigured instance must not mail a particular person.
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM;
    const recipient = z
      .string()
      .trim()
      .max(254)
      .email()
      .safeParse(process.env.CONTACT_SUPPORT_EMAIL);
    if (!apiKey || !from || !recipient.success) {
      res.status(503).json({
        error:
          "Support email delivery is not configured. Your message has not been sent or stored.",
        code: "CONTACT_UNAVAILABLE",
      });
      return;
    }

    const now = Date.now();
    for (const [client, value] of attempts) {
      if (value.expiresAt <= now) attempts.delete(client);
    }
    // Do not trust arbitrary forwarded headers when deriving the client address.
    const client = req.ip ?? req.socket.remoteAddress ?? "unknown";
    let attempt = attempts.get(client);
    if (!attempt) {
      if (attempts.size >= maxTrackedClients) {
        res
          .set("Retry-After", "60")
          .status(429)
          .json({ error: "Please try again later", code: "RATE_LIMITED" });
        return;
      }
      attempt = { count: 0, expiresAt: now + windowMs };
      attempts.set(client, attempt);
    }
    if (attempt.count >= 5) {
      res
        .set("Retry-After", String(Math.ceil((attempt.expiresAt - now) / 1000)))
        .status(429)
        .json({
          error: "Too many support requests. Please try again later.",
          code: "RATE_LIMITED",
        });
      return;
    }
    attempt.count += 1;

    const data = parsed.data;
    const text = [
      `Name: ${data.userName}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || "Not provided"}`,
      `Institution: ${data.institution || "Not provided"}`,
      `Project: ${data.projectName || "Not provided"}`,
      "",
      data.comments,
    ].join("\n");

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(10_000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: recipient.data,
          reply_to: data.email,
          subject: `CellSurf Support Request from ${data.userName}`,
          text,
        }),
      });
      // Discard upstream bodies instead of retaining or logging personal content.
      await response.body?.cancel();
      if (!response.ok) {
        console.warn("[Contact] Email provider rejected delivery", {
          status: response.status,
        });
        res.status(502).json({
          error: "Email delivery failed. Your message has not been stored.",
          code: "CONTACT_DELIVERY_FAILED",
        });
        return;
      }
      // No automatic email to an unverified recipient: this is not a mail relay.
      res.status(200).json({
        success: true,
        message:
          "Your support request has been submitted successfully. We'll get back to you soon.",
      });
    } catch {
      console.warn("[Contact] Email provider request failed or timed out");
      res.status(502).json({
        error: "Email delivery could not be confirmed. Please try again later.",
        code: "CONTACT_DELIVERY_FAILED",
      });
    }
  };
}

export const handleContactSubmission = createContactHandler();
