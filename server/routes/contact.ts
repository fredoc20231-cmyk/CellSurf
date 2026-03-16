import { Request, Response } from "express";

interface ContactRequest {
  userName: string;
  projectName?: string;
  institution?: string;
  email: string;
  phone?: string;
  comments: string;
}

// In-memory storage for contact submissions (in production, use a database)
const contactSubmissions: Array<ContactRequest & { timestamp: string }> = [];

export async function handleContactSubmission(req: Request, res: Response) {
  try {
    // Validate required fields
    const { userName, projectName, institution, email, phone, comments } = req.body as ContactRequest;

    if (!userName || !email || !comments) {
      return res.status(400).json({
        error: "Missing required fields: userName, email, and comments are required",
      });
    }

    // Basic email validation
    if (!email.includes("@")) {
      return res.status(400).json({
        error: "Invalid email address",
      });
    }

    // Store the contact submission
    const submission = {
      userName,
      projectName,
      institution,
      email,
      phone,
      comments,
      timestamp: new Date().toISOString(),
    };

    contactSubmissions.push(submission);

    // Log submission for server-side visibility
    console.log("📧 New Contact Submission:", submission);

    // Prepare email content for forwarding
    const emailSubject = `CellSurf Support Request from ${userName}`;
    const emailBody = `
Dear Support Team,

You have received a new support request from the CellSurf platform:

---
USER INFORMATION
---
Name: ${userName}
Email: ${email}
Phone: ${phone || "Not provided"}
Institution/Department: ${institution || "Not provided"}
Project Name: ${projectName || "Not provided"}
Timestamp: ${submission.timestamp}

---
MESSAGE
---
${comments}

---

Please reply to the user at: ${email}

Best regards,
CellSurf Contact Form System
    `;

    // Attempt to send email using Resend API or other email service
    await sendEmailViaService({
      to: "afadiel01@uchicago.edu",
      replyTo: email,
      subject: emailSubject,
      text: emailBody,
      html: generateHtmlEmail(userName, email, phone, institution, projectName, comments),
    });

    // Send confirmation email to user
    try {
      await sendEmailViaService({
        to: email,
        subject: "We received your CellSurf support request",
        html: generateConfirmationEmail(userName),
      });
    } catch (confirmError) {
      console.warn("Failed to send confirmation email to user:", confirmError);
      // Don't fail the entire request if confirmation email fails
    }

    return res.status(200).json({
      success: true,
      message: "Your support request has been submitted successfully. We'll get back to you soon.",
    });
  } catch (error) {
    console.error("Contact form submission error:", error);
    return res.status(500).json({
      error: "Failed to process your request. Please try again later.",
    });
  }
}

async function sendEmailViaService(emailData: {
  to: string;
  replyTo?: string;
  subject: string;
  text?: string;
  html?: string;
}): Promise<void> {
  // Try Resend API first (if configured)
  if (process.env.RESEND_API_KEY) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "support@cellsurf.app",
          to: emailData.to,
          replyTo: emailData.replyTo,
          subject: emailData.subject,
          html: emailData.html,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Resend API error: ${error}`);
      }

      console.log("Email sent successfully via Resend");
      return;
    } catch (error) {
      console.warn("Failed to send via Resend:", error);
      // Fall through to next method
    }
  }

  // Try standard SMTP if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    try {
      // This would require a proper SMTP library
      console.log("SMTP configured but nodemailer not available. Using in-memory storage only.");
      return;
    } catch (error) {
      console.warn("Failed to send via SMTP:", error);
    }
  }

  // Log warning if no email service is configured
  console.warn(
    "⚠️ No email service configured (set RESEND_API_KEY or SMTP_* env vars). Contact stored in memory."
  );
}

function generateHtmlEmail(
  userName: string,
  email: string,
  phone: string | undefined,
  institution: string | undefined,
  projectName: string | undefined,
  comments: string
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #7c3aed; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background-color: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
    .field { margin-bottom: 12px; }
    .field-label { font-weight: bold; color: #7c3aed; margin-bottom: 4px; }
    .field-value { background-color: white; padding: 8px; border-left: 3px solid #7c3aed; }
    .message-box { background-color: white; padding: 12px; border-left: 3px solid #7c3aed; margin-top: 12px; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">New CellSurf Support Request</h2>
    </div>
    <div class="content">
      <div class="field">
        <div class="field-label">User Name</div>
        <div class="field-value">${escapeHtml(userName)}</div>
      </div>
      
      <div class="field">
        <div class="field-label">Email</div>
        <div class="field-value"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></div>
      </div>
      
      ${phone ? `
      <div class="field">
        <div class="field-label">Phone</div>
        <div class="field-value">${escapeHtml(phone)}</div>
      </div>
      ` : ""}
      
      ${institution ? `
      <div class="field">
        <div class="field-label">Institution / Department</div>
        <div class="field-value">${escapeHtml(institution)}</div>
      </div>
      ` : ""}
      
      ${projectName ? `
      <div class="field">
        <div class="field-label">Project Name</div>
        <div class="field-value">${escapeHtml(projectName)}</div>
      </div>
      ` : ""}
      
      <div class="field">
        <div class="field-label">Message</div>
        <div class="message-box">${escapeHtml(comments).replace(/\n/g, "<br>")}</div>
      </div>
      
      <div class="footer">
        <p><strong>Reply to:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
        <p>This is an automated message from the CellSurf platform.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

function generateConfirmationEmail(userName: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #7c3aed; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background-color: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">Support Request Received</h2>
    </div>
    <div class="content">
      <p>Hello ${escapeHtml(userName)},</p>
      
      <p>Thank you for contacting CellSurf support. We have received your message and our team will review it shortly.</p>
      
      <p>We appreciate your feedback and will get back to you as soon as possible. If your issue is urgent, please feel free to reach out directly.</p>
      
      <p><strong>Best regards,</strong><br>
      The CellSurf Team</p>
    </div>
  </div>
</body>
</html>
  `;
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
