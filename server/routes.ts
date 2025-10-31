import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import sharp from "sharp";
import { validateImage } from "./utils/image-validation";
import { uploadImageToDrive } from "./integrations/google-drive";
import { createCourseSubmissionInNotion } from "./integrations/notion";
import { sendAdminNotification, sendInstructorConfirmation } from "./integrations/sendgrid";
import { insertCourseSubmissionSchema } from "@shared/schema";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'image/png' || file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
      cb(null, true);
    } else {
      cb(new Error('Only PNG and JPG images are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post('/api/course-submission', upload.fields([
    { name: 'instructorImage', maxCount: 1 },
    { name: 'heroImage', maxCount: 1 },
    { name: 'pageImage', maxCount: 1 }
  ]), async (req, res) => {
    try {
      // Parse form data
      const formData = JSON.parse(req.body.data);

      // Validate form data
      const validationResult = insertCourseSubmissionSchema.safeParse(formData);
      if (!validationResult.success) {
        console.error('Validation failed:', JSON.stringify(validationResult.error.errors, null, 2));
        return res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };

      // Validate instructor image (required)
      if (!files.instructorImage || files.instructorImage.length === 0) {
        return res.status(400).json({
          error: 'Instructor image is required'
        });
      }

      const instructorImage = files.instructorImage[0];
      const instructorValidation = await validateImage(
        instructorImage.buffer,
        280,
        280
      );

      if (!instructorValidation.isValid) {
        return res.status(400).json({
          error: instructorValidation.error
        });
      }

      // Validate hero image (optional)
      let heroImageUrl: string | undefined;
      if (files.heroImage && files.heroImage.length > 0) {
        const heroImage = files.heroImage[0];
        const heroValidation = await validateImage(
          heroImage.buffer,
          800,
          800
        );

        if (!heroValidation.isValid) {
          return res.status(400).json({
            error: `Hero image: ${heroValidation.error}`
          });
        }
      }

      // Validate page image (optional)
      let pageImageUrl: string | undefined;
      if (files.pageImage && files.pageImage.length > 0) {
        const pageImage = files.pageImage[0];
        const pageValidation = await validateImage(
          pageImage.buffer,
          1732,
          976
        );

        if (!pageValidation.isValid) {
          return res.status(400).json({
            error: `Page image: ${pageValidation.error}`
          });
        }
      }

      // Upload images to Google Drive
      const instructorName = formData.instructorName;
      const sanitizedInstructorName = instructorName.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '-').toLowerCase();

      // Convert instructor image to PNG and upload
      const instructorPngBuffer = await sharp(instructorImage.buffer)
        .png()
        .toBuffer();

      const instructorImageUrl = await uploadImageToDrive(
        `${sanitizedInstructorName}_instructor-image.png`,
        instructorPngBuffer,
        'image/png',
        instructorName
      );

      // Convert and upload hero image if provided
      if (files.heroImage && files.heroImage.length > 0) {
        const heroImage = files.heroImage[0];
        
        const heroPngBuffer = await sharp(heroImage.buffer)
          .png()
          .toBuffer();

        heroImageUrl = await uploadImageToDrive(
          `${sanitizedInstructorName}_hero-image.png`,
          heroPngBuffer,
          'image/png',
          instructorName
        );
      }

      // Convert and upload page image if provided
      if (files.pageImage && files.pageImage.length > 0) {
        const pageImage = files.pageImage[0];
        
        const pagePngBuffer = await sharp(pageImage.buffer)
          .png()
          .toBuffer();

        pageImageUrl = await uploadImageToDrive(
          `${sanitizedInstructorName}_page-image.png`,
          pagePngBuffer,
          'image/png',
          instructorName
        );
      }

      // Create submission data with image URLs
      const submissionData = {
        ...formData,
        instructorImageUrl,
        courseHeroImageUrl: heroImageUrl,
        coursePageImageUrl: pageImageUrl
      };

      // Create entry in Notion
      const notionPageId = await createCourseSubmissionInNotion(submissionData);

      // Send email notifications (fire-and-forget - don't block response or fail submission)
      const emailData = {
        instructorName: formData.instructorName,
        courseName: formData.courseName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        courseCost: formData.courseCost,
        courseFormat: formData.courseFormat,
        startDate: formData.startDate,
      };

      // Fire and forget - don't await
      Promise.allSettled([
        sendAdminNotification(emailData),
        // Note: instructor confirmation would be sent here if we collect instructor email
        // sendInstructorConfirmation({ ...emailData, instructorEmail: formData.instructorEmail })
      ]).then(results => {
        results.forEach((result, index) => {
          if (result.status === 'rejected') {
            const emailType = index === 0 ? 'admin' : 'instructor';
            console.error(`Failed to send ${emailType} notification email:`, result.reason);
          }
        });
      });

      // Return success response immediately
      res.json({
        success: true,
        message: 'Course submitted successfully',
        notionPageId,
        imageUrls: {
          instructor: instructorImageUrl,
          hero: heroImageUrl,
          page: pageImageUrl
        }
      });
    } catch (error) {
      console.error('Course submission error:', error);
      res.status(500).json({
        error: 'Failed to submit course',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
