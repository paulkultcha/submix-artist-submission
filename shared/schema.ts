import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Course Submission Schema
export const courseSubmissions = pgTable("course_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  instructorName: text("instructor_name").notNull(),
  instructorBio: text("instructor_bio").notNull(),
  courseName: text("course_name").notNull(),
  courseDescriptionShort: text("course_description_short").notNull(),
  courseDescriptionLong: text("course_description_long").notNull(),
  courseLanguage: text("course_language").notNull(),
  courseLevel: text("course_level").notNull(),
  maxStudents: integer("max_students").notNull(),
  courseFormat: text("course_format").notNull(),
  numberOfClasses: integer("number_of_classes"),
  classesPerWeek: integer("classes_per_week"),
  weekDays: text("week_days").array(),
  startDate: text("start_date").notNull(),
  startTime: text("start_time").notNull(),
  timezone: text("timezone").notNull(),
  courseLength: integer("course_length").notNull(),
  courseCost: text("course_cost").notNull(),
  payoutOption: text("payout_option").notNull(),
  payoutDetails: text("payout_details").notNull(),
  instructorImageUrl: text("instructor_image_url").notNull(),
  courseHeroImageUrl: text("course_hero_image_url"),
  coursePageImageUrl: text("course_page_image_url"),
  notionPageId: text("notion_page_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCourseSubmissionSchema = createInsertSchema(courseSubmissions, {
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  instructorName: z.string().min(1).max(50),
  instructorBio: z.string().min(1).max(300),
  courseName: z.string().min(1).max(50),
  courseDescriptionShort: z.string().min(1).max(250),
  courseDescriptionLong: z.string().min(1).max(1400),
  courseLanguage: z.enum(["English", "French", "German", "Italian", "Portuguese", "Spanish", "Other"]),
  courseLevel: z.enum(["Beginner", "Intermediate", "Advanced", "All Levels"]),
  maxStudents: z.number().min(1).max(50),
  courseFormat: z.enum(["Single Class", "Multiple Classes"]),
  numberOfClasses: z.number().min(1).max(24).optional(),
  classesPerWeek: z.number().min(1).max(7).optional(),
  weekDays: z.array(z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])).optional(),
  startDate: z.string(),
  startTime: z.string(),
  timezone: z.string(),
  courseLength: z.number().min(1),
  courseCost: z.string().regex(/^\d{1,4}\.\d{2}$/).refine(
    (val) => {
      const cost = parseFloat(val);
      return cost === 0 || cost >= 10;
    },
    { message: "Course cost must be $0.00 (free) or at least $10.00" }
  ),
  payoutOption: z.enum(["Stripe", "PayPal", "Other"]),
  payoutDetails: z.string().min(1).max(200),
  instructorImageUrl: z.string(),
  courseHeroImageUrl: z.string().optional(),
  coursePageImageUrl: z.string().optional(),
}).omit({
  id: true,
  notionPageId: true,
  createdAt: true,
});

export type InsertCourseSubmission = z.infer<typeof insertCourseSubmissionSchema>;
export type CourseSubmission = typeof courseSubmissions.$inferSelect;
