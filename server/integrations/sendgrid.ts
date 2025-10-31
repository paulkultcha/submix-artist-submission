import sgMail from '@sendgrid/mail';

// Initialize SendGrid with API key
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export interface CourseSubmissionEmailData {
  instructorName: string;
  courseName: string;
  instructorEmail?: string;
  firstName: string;
  lastName: string;
  courseCost: string;
  courseFormat: string;
  startDate: string;
}

/**
 * Send email notification to admin when a new course is submitted
 */
export async function sendAdminNotification(data: CourseSubmissionEmailData): Promise<void> {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('SENDGRID_API_KEY not configured - skipping email notification');
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@submix.io';
  const fromEmail = process.env.FROM_EMAIL || 'noreply@submix.io';

  const msg = {
    to: adminEmail,
    from: fromEmail,
    subject: `New Course Submission: ${data.courseName}`,
    text: `
New Course Submission

Instructor Information:
- Name: ${data.firstName} ${data.lastName}
- Instructor Display Name: ${data.instructorName}

Course Details:
- Course Name: ${data.courseName}
- Format: ${data.courseFormat}
- Cost: $${data.courseCost}
- Start Date: ${data.startDate}

Please review this submission in your Notion database.
    `.trim(),
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Aktiv Grotesk', Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #ff4d00; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 20px; }
    .section { margin-bottom: 20px; }
    .label { font-weight: 600; color: #666; }
    .value { color: #222; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">New Course Submission</h1>
    </div>
    <div class="content">
      <div class="section">
        <h2 style="color: #ff4d00;">Instructor Information</h2>
        <p><span class="label">Name:</span> <span class="value">${data.firstName} ${data.lastName}</span></p>
        <p><span class="label">Instructor Display Name:</span> <span class="value">${data.instructorName}</span></p>
      </div>
      <div class="section">
        <h2 style="color: #ff4d00;">Course Details</h2>
        <p><span class="label">Course Name:</span> <span class="value">${data.courseName}</span></p>
        <p><span class="label">Format:</span> <span class="value">${data.courseFormat}</span></p>
        <p><span class="label">Cost:</span> <span class="value">$${data.courseCost}</span></p>
        <p><span class="label">Start Date:</span> <span class="value">${data.startDate}</span></p>
      </div>
      <p>Please review this submission in your Notion database.</p>
    </div>
  </div>
</body>
</html>
    `.trim(),
  };

  try {
    await sgMail.send(msg);
    console.log(`Admin notification sent to ${adminEmail}`);
  } catch (error) {
    console.error('Failed to send admin email:', error);
    throw error;
  }
}

/**
 * Send confirmation email to instructor when their course is submitted
 */
export async function sendInstructorConfirmation(data: CourseSubmissionEmailData): Promise<void> {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('SENDGRID_API_KEY not configured - skipping email notification');
    return;
  }

  if (!data.instructorEmail) {
    console.warn('Instructor email not provided - skipping confirmation email');
    return;
  }

  const fromEmail = process.env.FROM_EMAIL || 'noreply@submix.io';

  const msg = {
    to: data.instructorEmail,
    from: fromEmail,
    subject: `Course Submission Received: ${data.courseName}`,
    text: `
Hi ${data.firstName},

Thank you for submitting your course "${data.courseName}" to Submix Marketplace!

We've received your submission and our team will review it shortly. Here's what happens next:

1. Our team will review your course details and materials
2. We'll verify all information is complete and accurate
3. You'll receive a confirmation email once your course is approved

Course Summary:
- Course Name: ${data.courseName}
- Format: ${data.courseFormat}
- Cost: $${data.courseCost}
- Start Date: ${data.startDate}

If you have any questions, please don't hesitate to reach out to our support team.

Best regards,
The Submix Team
    `.trim(),
    html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Aktiv Grotesk', Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #ff4d00; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .section { margin-bottom: 20px; }
    .label { font-weight: 600; color: #666; }
    .value { color: #222; }
    .footer { background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">Course Submission Received</h1>
    </div>
    <div class="content">
      <p>Hi ${data.firstName},</p>
      <p>Thank you for submitting your course <strong>"${data.courseName}"</strong> to Submix Marketplace!</p>
      <p>We've received your submission and our team will review it shortly. Here's what happens next:</p>
      <ol>
        <li>Our team will review your course details and materials</li>
        <li>We'll verify all information is complete and accurate</li>
        <li>You'll receive a confirmation email once your course is approved</li>
      </ol>
      <div class="section">
        <h3 style="color: #ff4d00;">Course Summary</h3>
        <p><span class="label">Course Name:</span> <span class="value">${data.courseName}</span></p>
        <p><span class="label">Format:</span> <span class="value">${data.courseFormat}</span></p>
        <p><span class="label">Cost:</span> <span class="value">$${data.courseCost}</span></p>
        <p><span class="label">Start Date:</span> <span class="value">${data.startDate}</span></p>
      </div>
      <p>If you have any questions, please don't hesitate to reach out to our support team.</p>
      <p>Best regards,<br>The Submix Team</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} Submix. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `.trim(),
  };

  try {
    await sgMail.send(msg);
    console.log(`Confirmation email sent to ${data.instructorEmail}`);
  } catch (error) {
    console.error('Failed to send instructor email:', error);
    throw error;
  }
}
