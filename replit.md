# Course Submission Form - Submix Marketplace

## Overview

This is a course submission platform for Submix.io Marketplace, enabling music educators and professionals to submit their courses for listing. The application features a comprehensive multi-section form that collects instructor information, course details, scheduling, pricing, and media assets. Submissions are stored in Notion for review, with images uploaded to Google Drive.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework:** React with TypeScript, using Vite as the build tool
- **Routing:** Wouter (lightweight client-side routing)
- **State Management:** React Hook Form for form state, TanStack Query for server state
- **UI Components:** Shadcn/ui component library built on Radix UI primitives
- **Styling:** Tailwind CSS with custom design system

**Design Philosophy:**
- Progressive disclosure with logical form sections
- Real-time validation and immediate feedback
- Accessibility-first approach with ARIA labels and keyboard navigation
- Mobile-responsive design following the "new-york" Shadcn style

**Key Components:**
- `CharacterCountInput`: Reusable input with character limit tracking and validation
- `ImageUpload`: Drag-and-drop image uploader with dimension validation, crop/resize functionality using react-image-crop
- Form validation using Zod schemas with react-hook-form integration

**Recent Updates (October 31, 2025):**
- Added image preview and crop/resize tools - users can now upload images of any size and crop/resize them to meet exact dimension requirements (280×280px, 800×280px, 1732×976px)
- Image cropper maintains correct aspect ratios and automatically resizes to target dimensions
- **Reduced image cropper size** - Changed modal from max-w-4xl to max-w-2xl and image preview from 60vh to 30vh height to ensure users can see full cropping window and submit button without excessive scrolling
- Implemented Submix branding: added Submix logo, Aktiv Grotesk font family, and updated color scheme to use Submix orange (#ff4d00) as primary color
- **Logo positioning** - Moved Submix logo to top left corner of the page (previously centered above form title)
- Added Free course checkbox and $10 minimum validation - courses can be marked as free ($0.00) or must cost at least $10.00 with real-time validation feedback
- **Added validation feedback system** - Comprehensive amber-colored validation summary appears above submit button showing exactly which fields are missing (e.g., "Upload required instructor image", "Enter first name"), providing clear guidance without blocking form interaction
- **Updated course cost placeholder** - Changed recommended price from $99.99 to $49.99 in greyed-out placeholder text

**Recent Updates (November 3, 2025):**
- **Fixed Notion API integration** - Simplified to create standalone pages instead of using database properties (which was causing API validation errors)
- **Improved Google Drive folder structure** - Images now organized with date-stamped instructor folders for better sorting and management
- Updated folder naming convention to include submission date (YYYY-MM-DD format) for chronological sorting

### Backend Architecture

**Technology Stack:**
- **Runtime:** Node.js with Express.js
- **Language:** TypeScript with ES modules
- **File Upload:** Multer for multipart form data handling
- **Image Processing:** Sharp for image validation and manipulation

**API Structure:**
- Single POST endpoint `/api/course-submission` handles form submission
- Multipart form data with up to 3 image uploads (instructor, hero, page images)
- Form data validation using Zod schemas shared between client and server

**Design Decisions:**
- Form data sent as JSON in request body, separate from file uploads
- Server-side validation mirrors client-side validation for security
- Image dimension validation happens server-side before upload

### Data Storage Solutions

**Database:**
- **ORM:** Drizzle ORM configured for PostgreSQL
- **Schema:** Single `course_submissions` table with comprehensive fields for all form data
- **Migration Strategy:** Schema-first approach with migrations in `./migrations` directory

**Key Schema Decisions:**
- Array fields (weekDays) stored as PostgreSQL arrays
- Timestamps for submission tracking
- Optional Notion page ID for linking to external documentation
- Image URLs stored after successful Google Drive upload

### External Dependencies

**Google Drive Integration:**
- Used for storing uploaded course images (instructor photos, hero images, page images)
- **Folder Structure:** All submissions stored under a parent folder called "Submix Course Submissions" (automatically created on first submission)
- **Organization:** Each instructor submission creates a date-stamped folder: `YYYY-MM-DD - Instructor Name`
- **Sorting:** Date prefix enables chronological sorting with newest submissions appearing at top when sorted by name
- **Customization:** Parent folder name can be changed via GOOGLE_DRIVE_PARENT_FOLDER_NAME environment variable
- OAuth2 authentication via Replit Connectors with `drive.file` scope
- Client initialization with token refresh logic
- All uploaded images are automatically made publicly accessible (read-only)

**Notion Integration:**
- Course submission data stored as standalone Notion pages in Submix Teamspace with formatted content
- **Page Naming:** Date-prefixed titles in format `YYYY-MM-DD - Instructor Name - Course Name` for chronological sorting
- **Organization:** All submissions created as child pages of Submix Teamspace Home (page ID: 29c6be686796813cba8fda7c3854a195)
- **Sorting:** Pages are separate (not nested under each other) with newest first when sorted by name
- OAuth2 authentication via Replit Connectors
- Each submission creates a new Notion page with all form fields organized into sections
- Pages include emoji icons, callouts, headings, and bullet points for easy reading
- Notion page ID stored back in database for reference

**Replit Connectors:**
- Centralized authentication system for Google Drive and Notion
- Token refresh handled automatically
- Environment-based configuration (REPL_IDENTITY for development, WEB_REPL_RENEWAL for production)

**Authentication Flow:**
- Connections configured via Replit's connector infrastructure
- Access tokens retrieved on-demand with automatic caching
- Token expiry checked before use, refreshed when needed

### Form Validation Strategy

**Client-Side:**
- Real-time character count feedback
- Immediate validation on blur
- Image dimension checking before upload
- Required field enforcement

**Server-Side:**
- Zod schema validation for all form fields
- File type and size limits enforced by Multer
- Image dimension validation using Sharp
- Prevents submission of invalid data

**Shared Schema:**
- Single source of truth in `shared/schema.ts`
- Used by both client and server for consistency
- Ensures type safety across the full stack

### Email Notifications

**Status:** Implemented using SendGrid (@sendgrid/mail package)

**Implementation Details:**
- Sends admin notification email after successful course submission
- Uses Submix-branded HTML email templates with orange (#ff4d00) accent color
- Gracefully handles missing SENDGRID_API_KEY (logs warning, doesn't fail submission)
- Email sending is non-blocking - submission succeeds even if email fails
- Configurable via environment variables:
  - SENDGRID_API_KEY: SendGrid API key for sending emails
  - ADMIN_EMAIL: Admin recipient email (defaults to admin@submix.io)
  - FROM_EMAIL: Sender email address (defaults to noreply@submix.io)

**Email Templates:**
- Admin notification: includes instructor info, course details, and Notion link
- Instructor confirmation: welcome email with submission summary (requires instructor email field)

### Branding & Design

**Submix Visual Identity:**
- **Logo:** Submix Black Stacked logo displayed at top of form
- **Typography:** Aktiv Grotesk font family (Regular, Medium, SemiBold, Bold weights)
- **Primary Color:** Submix Orange (#ff4d00 / HSL 17 100% 50%)
- **Design System:** Follows Submix's core CSS design tokens for consistency