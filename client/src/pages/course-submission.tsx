import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCourseSubmissionSchema, type InsertCourseSubmission } from "@shared/schema";
import { CharacterCountInput } from "@/components/CharacterCountInput";
import { ImageUpload } from "@/components/ImageUpload";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, CalendarIcon, CheckCircle2 } from "lucide-react";
import { format, addDays } from "date-fns";
import { cn } from "@/lib/utils";
import { z } from "zod";

const LANGUAGES = ["English", "French", "German", "Italian", "Portuguese", "Spanish", "Other"] as const;
const LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"] as const;
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const PAYOUT_OPTIONS = ["Stripe", "PayPal", "Other"] as const;

const TIMEZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Tokyo", "Asia/Shanghai",
  "Australia/Sydney", "Pacific/Auckland"
];

function generateTimeSlots() {
  const slots: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min = 0; min < 60; min += 15) {
      slots.push(`${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
    }
  }
  return slots;
}

const TIME_SLOTS = generateTimeSlots();

export default function CourseSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    instructorName: "",
    instructorBio: "",
    courseName: "",
    courseDescriptionShort: "",
    courseDescriptionLong: "",
    courseLanguage: "",
    courseLevel: "",
    maxStudents: "",
    courseFormat: "" as "Single Class" | "Multiple Classes" | "",
    numberOfClasses: "",
    classesPerWeek: "",
    weekDays: [] as string[],
    startDate: undefined as Date | undefined,
    startTime: "",
    timezone: "",
    courseLength: "",
    courseCost: "",
    isFree: false,
    payoutOption: "" as "Stripe" | "PayPal" | "Other" | "",
    payoutDetails: "",
  });

  const [imageFiles, setImageFiles] = useState<{
    instructor: File | null;
    hero: File | null;
    page: File | null;
  }>({
    instructor: null,
    hero: null,
    page: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleWeekDayToggle = (day: string) => {
    const maxAllowed = parseInt(formData.classesPerWeek) || 7;
    const currentDays = formData.weekDays;
    
    if (currentDays.includes(day)) {
      handleInputChange("weekDays", currentDays.filter(d => d !== day));
    } else if (currentDays.length < maxAllowed) {
      handleInputChange("weekDays", [...currentDays, day]);
    }
  };

  // Check if required fields are filled
  const isFormComplete = () => {
    // Check instructor image FIRST - it's required
    if (!imageFiles.instructor) {
      return false;
    }

    const requiredTextFields = [
      formData.firstName,
      formData.lastName,
      formData.instructorName,
      formData.instructorBio,
      formData.courseName,
      formData.courseDescriptionShort,
      formData.courseDescriptionLong,
      formData.courseLanguage,
      formData.courseLevel,
      formData.maxStudents,
      formData.courseFormat,
      formData.startTime,
      formData.timezone,
      formData.courseLength,
      formData.courseCost,
      formData.payoutOption,
      formData.payoutDetails,
    ];

    // Check all required text fields
    if (!requiredTextFields.every(field => field && String(field).trim())) {
      return false;
    }

    // Check start date
    if (!formData.startDate) {
      return false;
    }

    // Check conditional fields for Multiple Classes
    if (formData.courseFormat === "Multiple Classes") {
      if (!formData.numberOfClasses || !formData.classesPerWeek || formData.weekDays.length === 0) {
        return false;
      }
    }

    return true;
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.instructorName.trim()) newErrors.instructorName = "Instructor name is required";
    if (!formData.instructorBio.trim()) newErrors.instructorBio = "Instructor bio is required";
    if (!formData.courseName.trim()) newErrors.courseName = "Course name is required";
    if (!formData.courseDescriptionShort.trim()) newErrors.courseDescriptionShort = "Short description is required";
    if (!formData.courseDescriptionLong.trim()) newErrors.courseDescriptionLong = "Long description is required";
    if (!formData.courseLanguage) newErrors.courseLanguage = "Course language is required";
    if (!formData.courseLevel) newErrors.courseLevel = "Course level is required";
    if (!formData.maxStudents || parseInt(formData.maxStudents) < 1 || parseInt(formData.maxStudents) > 50) {
      newErrors.maxStudents = "Enter a number between 1 and 50";
    }
    if (!formData.courseFormat) newErrors.courseFormat = "Course format is required";

    if (formData.courseFormat === "Multiple Classes") {
      if (!formData.numberOfClasses || parseInt(formData.numberOfClasses) < 1 || parseInt(formData.numberOfClasses) > 24) {
        newErrors.numberOfClasses = "Enter a number between 1 and 24";
      }
      if (!formData.classesPerWeek) newErrors.classesPerWeek = "Classes per week is required";
      if (formData.weekDays.length === 0) newErrors.weekDays = "Select at least one day";
    }

    if (!formData.startDate) newErrors.startDate = "Start date is required";
    if (!formData.startTime) newErrors.startTime = "Start time is required";
    if (!formData.timezone) newErrors.timezone = "Timezone is required";
    if (!formData.courseLength || parseInt(formData.courseLength) < 1) {
      newErrors.courseLength = "Course length in minutes is required";
    }

    // Validate course cost
    if (!formData.courseCost.match(/^\d{1,4}\.\d{2}$/)) {
      newErrors.courseCost = "Enter a valid price (e.g., 99.99)";
    } else {
      const costValue = parseFloat(formData.courseCost);
      if (formData.isFree && costValue !== 0) {
        newErrors.courseCost = "Free courses must be $0.00";
      } else if (!formData.isFree && costValue < 10) {
        newErrors.courseCost = "Paid courses must be at least $10.00";
      }
    }

    if (!formData.payoutOption) newErrors.payoutOption = "Payout option is required";
    if (!formData.payoutDetails.trim()) newErrors.payoutDetails = "Payout details are required";

    if (!imageFiles.instructor) newErrors.instructorImage = "Instructor image is required (280×280 pixels)";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare form data for submission
      const submissionData = new FormData();
      
      // Add all text fields as JSON
      const textData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        instructorName: formData.instructorName,
        instructorBio: formData.instructorBio,
        courseName: formData.courseName,
        courseDescriptionShort: formData.courseDescriptionShort,
        courseDescriptionLong: formData.courseDescriptionLong,
        courseLanguage: formData.courseLanguage,
        courseLevel: formData.courseLevel,
        maxStudents: parseInt(formData.maxStudents),
        courseFormat: formData.courseFormat,
        numberOfClasses: formData.numberOfClasses ? parseInt(formData.numberOfClasses) : undefined,
        classesPerWeek: formData.classesPerWeek ? parseInt(formData.classesPerWeek) : undefined,
        weekDays: formData.courseFormat === "Multiple Classes" ? formData.weekDays : undefined,
        startDate: formData.startDate ? format(formData.startDate, 'yyyy-MM-dd') : '',
        startTime: formData.startTime,
        timezone: formData.timezone,
        courseLength: parseInt(formData.courseLength),
        courseCost: formData.courseCost,
        payoutOption: formData.payoutOption,
        payoutDetails: formData.payoutDetails,
      };

      submissionData.append('data', JSON.stringify(textData));

      // Add image files
      if (imageFiles.instructor) {
        submissionData.append('instructorImage', imageFiles.instructor);
      }
      if (imageFiles.hero) {
        submissionData.append('heroImage', imageFiles.hero);
      }
      if (imageFiles.page) {
        submissionData.append('pageImage', imageFiles.page);
      }

      // Submit to backend
      const response = await fetch('/api/course-submission', {
        method: 'POST',
        body: submissionData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to submit course');
      }

      setIsSubmitting(false);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setIsSubmitting(false);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit course. Please try again.';
      setErrors({ submit: errorMessage });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isMultipleClasses = formData.courseFormat === "Multiple Classes";

  return (
    <div className="min-h-screen bg-background">
      {/* Logo in top left */}
      <div className="px-6 pt-8 md:px-8">
        <img 
          src="/logo-submix.png" 
          alt="Submix Logo" 
          className="h-12 w-auto"
        />
      </div>
      
      <div className="mx-auto max-w-3xl px-6 py-8 md:px-8 md:py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Submix Course Submission
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Share your music expertise with students worldwide. Complete this form to submit your course for review.
          </p>
        </div>

        {/* Success Message */}
        {isSuccess && (
          <div className="mb-8 p-6 bg-green-50 dark:bg-green-950/20 border-2 border-green-500 rounded-lg">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-green-900 dark:text-green-100">Course Submitted Successfully!</h3>
                <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                  Thank you for your submission. We'll review your course and get back to you soon.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {errors.submit && (
          <div className="mb-8 p-6 bg-destructive/10 border-2 border-destructive rounded-lg" data-testid="error-submit">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-destructive flex items-center justify-center flex-shrink-0">
                <span className="text-destructive-foreground text-sm font-bold">!</span>
              </div>
              <div>
                <h3 className="font-semibold text-destructive">Submission Failed</h3>
                <p className="text-sm text-destructive/80 mt-1">
                  {errors.submit}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-card rounded-lg p-8 md:p-12 shadow-lg border border-card-border">
          {/* Instructor Information Section */}
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Instructor Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <CharacterCountInput
                label="First Name"
                value={formData.firstName}
                onChange={(e) => handleInputChange("firstName", e.target.value)}
                maxLength={50}
                error={errors.firstName}
              />
              <CharacterCountInput
                label="Last Name"
                value={formData.lastName}
                onChange={(e) => handleInputChange("lastName", e.target.value)}
                maxLength={50}
                error={errors.lastName}
              />
            </div>

            <CharacterCountInput
              label="Instructor's Name"
              value={formData.instructorName}
              onChange={(e) => handleInputChange("instructorName", e.target.value)}
              maxLength={50}
              error={errors.instructorName}
            />

            <CharacterCountInput
              label="Instructor's Bio"
              value={formData.instructorBio}
              onChange={(e) => handleInputChange("instructorBio", e.target.value)}
              maxLength={300}
              multiline
              rows={4}
              error={errors.instructorBio}
            />
          </div>

          {/* Course Details Section */}
          <div className="space-y-6 mt-12 pt-12 border-t border-border">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Course Details
            </h2>

            <CharacterCountInput
              label="Course Name"
              value={formData.courseName}
              onChange={(e) => handleInputChange("courseName", e.target.value)}
              maxLength={50}
              error={errors.courseName}
            />

            <CharacterCountInput
              label="Course Description (Short)"
              value={formData.courseDescriptionShort}
              onChange={(e) => handleInputChange("courseDescriptionShort", e.target.value)}
              maxLength={250}
              multiline
              rows={3}
              error={errors.courseDescriptionShort}
            />

            <CharacterCountInput
              label="Course Description (Long)"
              value={formData.courseDescriptionLong}
              onChange={(e) => handleInputChange("courseDescriptionLong", e.target.value)}
              maxLength={1400}
              multiline
              rows={8}
              error={errors.courseDescriptionLong}
            />
          </div>

          {/* Course Settings Section */}
          <div className="space-y-6 mt-12 pt-12 border-t border-border">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Course Settings
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-sm font-semibold uppercase tracking-wide">Course Language</Label>
                <Select value={formData.courseLanguage} onValueChange={(value) => handleInputChange("courseLanguage", value)}>
                  <SelectTrigger className="h-12" data-testid="select-course-language">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map(lang => (
                      <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.courseLanguage && <p className="text-xs text-destructive">{errors.courseLanguage}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold uppercase tracking-wide">Course Level</Label>
                <Select value={formData.courseLevel} onValueChange={(value) => handleInputChange("courseLevel", value)}>
                  <SelectTrigger className="h-12" data-testid="select-course-level">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    {LEVELS.map(level => (
                      <SelectItem key={level} value={level}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.courseLevel && <p className="text-xs text-destructive">{errors.courseLevel}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Total Number of Students</Label>
              <p className="text-xs text-muted-foreground">Max 50 students</p>
              <Input
                type="number"
                min="1"
                max="50"
                value={formData.maxStudents}
                onChange={(e) => handleInputChange("maxStudents", e.target.value)}
                className="w-24 h-12 text-center"
                inputMode="numeric"
                data-testid="input-max-students"
              />
              {errors.maxStudents && <p className="text-xs text-destructive">{errors.maxStudents}</p>}
            </div>
          </div>

          {/* Format & Schedule Section */}
          <div className="space-y-6 mt-12 pt-12 border-t border-border">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Format & Schedule
            </h2>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Course Format</Label>
              <RadioGroup 
                value={formData.courseFormat} 
                onValueChange={(value) => handleInputChange("courseFormat", value as any)}
                className="flex gap-6"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="Single Class" id="single" data-testid="radio-single-class" />
                  <Label htmlFor="single" className="cursor-pointer font-normal">Single Class</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="Multiple Classes" id="multiple" data-testid="radio-multiple-classes" />
                  <Label htmlFor="multiple" className="cursor-pointer font-normal">Multiple Classes</Label>
                </div>
              </RadioGroup>
              {errors.courseFormat && <p className="text-xs text-destructive">{errors.courseFormat}</p>}
            </div>

            {/* Conditional Fields for Multiple Classes */}
            <div className={cn(
              "space-y-6 mt-8 transition-opacity duration-200",
              !isMultipleClasses && "opacity-50 pointer-events-none"
            )}>
              <div className="space-y-2">
                <Label className="text-sm font-semibold uppercase tracking-wide">Number of Classes</Label>
                <p className="text-xs text-muted-foreground">Max 24 Classes</p>
                <Input
                  type="number"
                  min="1"
                  max="24"
                  value={formData.numberOfClasses}
                  onChange={(e) => handleInputChange("numberOfClasses", e.target.value)}
                  className="w-24 h-12 text-center"
                  inputMode="numeric"
                  disabled={!isMultipleClasses}
                  data-testid="input-number-of-classes"
                />
                {errors.numberOfClasses && <p className="text-xs text-destructive">{errors.numberOfClasses}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold uppercase tracking-wide">How Many Classes / Week</Label>
                <Select 
                  value={formData.classesPerWeek} 
                  onValueChange={(value) => handleInputChange("classesPerWeek", value)}
                  disabled={!isMultipleClasses}
                >
                  <SelectTrigger className="h-12 w-32" data-testid="select-classes-per-week">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7].map(num => (
                      <SelectItem key={num} value={String(num)}>{num}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.classesPerWeek && <p className="text-xs text-destructive">{errors.classesPerWeek}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold uppercase tracking-wide">Which Day(s) In The Week</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {WEEKDAYS.map(day => {
                    const isSelected = formData.weekDays.includes(day);
                    const maxAllowed = parseInt(formData.classesPerWeek) || 7;
                    const isDisabled = !isMultipleClasses || (!isSelected && formData.weekDays.length >= maxAllowed);
                    
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleWeekDayToggle(day)}
                        disabled={isDisabled}
                        data-testid={`checkbox-${day.toLowerCase()}`}
                        className={cn(
                          "h-12 rounded-md border-2 transition-all duration-150 hover-elevate active-elevate-2",
                          isSelected && "bg-primary text-primary-foreground border-primary-border",
                          !isSelected && "bg-background border-border",
                          isDisabled && "opacity-40 cursor-not-allowed"
                        )}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                {errors.weekDays && <p className="text-xs text-destructive">{errors.weekDays}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Course Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-12 w-full justify-start text-left font-normal",
                      !formData.startDate && "text-muted-foreground"
                    )}
                    data-testid="button-start-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.startDate ? format(formData.startDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.startDate}
                    onSelect={(date) => handleInputChange("startDate", date)}
                    disabled={(date) => date < addDays(new Date(), 1)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.startDate && <p className="text-xs text-destructive">{errors.startDate}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Course Starting Time</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select value={formData.startTime} onValueChange={(value) => handleInputChange("startTime", value)}>
                  <SelectTrigger className="h-12" data-testid="select-start-time">
                    <SelectValue placeholder="Select time (24h)" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {TIME_SLOTS.map(time => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={formData.timezone} onValueChange={(value) => handleInputChange("timezone", value)}>
                  <SelectTrigger className="h-12" data-testid="select-timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {TIMEZONES.map(tz => (
                      <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {errors.startTime && <p className="text-xs text-destructive">{errors.startTime}</p>}
              {errors.timezone && <p className="text-xs text-destructive">{errors.timezone}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Course Time Length</Label>
              <p className="text-xs text-muted-foreground">Time is in minutes</p>
              <Input
                type="number"
                min="1"
                value={formData.courseLength}
                onChange={(e) => handleInputChange("courseLength", e.target.value)}
                className="w-32 h-12 text-center"
                inputMode="numeric"
                placeholder="60"
                data-testid="input-course-length"
              />
              {errors.courseLength && <p className="text-xs text-destructive">{errors.courseLength}</p>}
            </div>
          </div>

          {/* Pricing & Payment Section */}
          <div className="space-y-6 mt-12 pt-12 border-t border-border">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Pricing & Payment
            </h2>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Total Course Cost / Student</Label>
              <p className="text-xs text-muted-foreground">Courses are billed in $ USD. Min cost is $10. If it's a free course, check Free.</p>
              <div className="flex items-center gap-4">
                <div className="relative w-48">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    type="text"
                    value={formData.courseCost}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d.]/g, '');
                      const parts = value.split('.');
                      let formatted = parts[0].slice(0, 4);
                      if (parts.length > 1) {
                        formatted += '.' + parts[1].slice(0, 2);
                      }
                      handleInputChange("courseCost", formatted);
                    }}
                    onBlur={(e) => {
                      let value = e.target.value;
                      
                      // Auto-format to 2 decimal places
                      if (value && !value.includes('.')) {
                        value = value + '.00';
                        handleInputChange("courseCost", value);
                      } else if (value && value.includes('.')) {
                        const parts = value.split('.');
                        const decimals = parts[1] || '';
                        if (decimals.length === 0) {
                          value = parts[0] + '.00';
                          handleInputChange("courseCost", value);
                        } else if (decimals.length === 1) {
                          value = parts[0] + '.' + decimals + '0';
                          handleInputChange("courseCost", value);
                        }
                      }
                      
                      // Validate the formatted value
                      if (value && value.match(/^\d{1,4}\.\d{2}$/)) {
                        const costValue = parseFloat(value);
                        const newErrors = { ...errors };
                        
                        if (formData.isFree && costValue !== 0) {
                          newErrors.courseCost = "Free courses must be $0.00";
                        } else if (!formData.isFree && costValue < 10 && costValue !== 0) {
                          newErrors.courseCost = "Paid courses must be at least $10.00";
                        } else {
                          delete newErrors.courseCost;
                        }
                        
                        setErrors(newErrors);
                      }
                    }}
                    disabled={formData.isFree}
                    className="h-12 pl-8"
                    placeholder="49.99"
                    data-testid="input-course-cost"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="free-course"
                    checked={formData.isFree}
                    onCheckedChange={(checked) => {
                      handleInputChange("isFree", checked === true);
                      if (checked === true) {
                        handleInputChange("courseCost", "0.00");
                        // Clear any cost validation errors when marking as free
                        const newErrors = { ...errors };
                        delete newErrors.courseCost;
                        setErrors(newErrors);
                      } else if (formData.courseCost === "0.00") {
                        handleInputChange("courseCost", "");
                      }
                    }}
                    data-testid="checkbox-free-course"
                  />
                  <Label htmlFor="free-course" className="cursor-pointer font-normal">Free</Label>
                </div>
              </div>
              {errors.courseCost && <p className="text-xs text-destructive">{errors.courseCost}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Payout Options</Label>
              <RadioGroup 
                value={formData.payoutOption} 
                onValueChange={(value) => handleInputChange("payoutOption", value as any)}
                className="flex gap-6"
              >
                {PAYOUT_OPTIONS.map(option => (
                  <div key={option} className="flex items-center gap-2">
                    <RadioGroupItem value={option} id={option.toLowerCase()} data-testid={`radio-payout-${option.toLowerCase()}`} />
                    <Label htmlFor={option.toLowerCase()} className="cursor-pointer font-normal">{option}</Label>
                  </div>
                ))}
              </RadioGroup>
              {errors.payoutOption && <p className="text-xs text-destructive">{errors.payoutOption}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold uppercase tracking-wide">Payout Account Details</Label>
              <Input
                value={formData.payoutDetails}
                onChange={(e) => handleInputChange("payoutDetails", e.target.value)}
                maxLength={200}
                placeholder="Enter Stripe or PayPal account ID/Email or let us know payment info"
                className="h-12"
                data-testid="input-payout-details"
              />
              <p className="text-xs font-mono text-muted-foreground text-right">
                {formData.payoutDetails.length} of 200 Character Limit
              </p>
              {errors.payoutDetails && <p className="text-xs text-destructive">{errors.payoutDetails}</p>}
            </div>
          </div>

          {/* Media Assets Section */}
          <div className="space-y-6 mt-12 pt-12 border-t border-border">
            <h2 className="text-2xl font-semibold text-foreground pb-4 border-b border-border">
              Media Assets
            </h2>

            <ImageUpload
              label="Instructor Image Upload"
              subtitle="Image must be in .PNG or .JPG format and be 280 × 280 pixels in size"
              required
              dimensions={{ width: 280, height: 280 }}
              onFileSelect={(file) => setImageFiles(prev => ({ ...prev, instructor: file }))}
              error={errors.instructorImage}
              testId="upload-instructor-image"
            />

            <ImageUpload
              label="Course Hero Image"
              subtitle="Image must be in .PNG or .JPG format and be 800 × 800 pixels in size"
              dimensions={{ width: 800, height: 800 }}
              onFileSelect={(file) => setImageFiles(prev => ({ ...prev, hero: file }))}
              testId="upload-hero-image"
            />

            <ImageUpload
              label="Course Page Image"
              subtitle="Image must be in .PNG or .JPG format and be 1732 × 976 pixels in size"
              dimensions={{ width: 1732, height: 976 }}
              onFileSelect={(file) => setImageFiles(prev => ({ ...prev, page: file }))}
              testId="upload-page-image"
            />
          </div>

          {/* Validation Summary */}
          {!isFormComplete() && !isSubmitting && !isSuccess && (
            <div className="mt-12 p-4 bg-amber-50 dark:bg-amber-950/20 border-l-4 border-amber-500 rounded-md" data-testid="validation-summary">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-amber-500">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-2">
                    Please complete the following to submit:
                  </h3>
                  <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1 list-disc list-inside">
                    {!imageFiles.instructor && <li>Upload required instructor image (280×280 pixels)</li>}
                    {!formData.firstName.trim() && <li>Enter first name</li>}
                    {!formData.lastName.trim() && <li>Enter last name</li>}
                    {!formData.instructorName.trim() && <li>Enter instructor name</li>}
                    {!formData.instructorBio.trim() && <li>Enter instructor bio</li>}
                    {!formData.courseName.trim() && <li>Enter course name</li>}
                    {!formData.courseDescriptionShort.trim() && <li>Enter short description</li>}
                    {!formData.courseDescriptionLong.trim() && <li>Enter long description</li>}
                    {!formData.courseLanguage && <li>Select course language</li>}
                    {!formData.courseLevel && <li>Select course level</li>}
                    {!formData.maxStudents && <li>Enter maximum students</li>}
                    {!formData.courseFormat && <li>Select course format</li>}
                    {formData.courseFormat === "Multiple Classes" && !formData.numberOfClasses && <li>Enter number of classes</li>}
                    {formData.courseFormat === "Multiple Classes" && !formData.classesPerWeek && <li>Enter classes per week</li>}
                    {formData.courseFormat === "Multiple Classes" && formData.weekDays.length === 0 && <li>Select at least one weekday</li>}
                    {!formData.startDate && <li>Select start date</li>}
                    {!formData.startTime && <li>Select start time</li>}
                    {!formData.timezone && <li>Select timezone</li>}
                    {!formData.courseLength && <li>Enter course length</li>}
                    {!formData.courseCost && <li>Enter course cost or check Free</li>}
                    {!formData.payoutOption && <li>Select payout option</li>}
                    {!formData.payoutDetails.trim() && <li>Enter payout details</li>}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="mt-8 flex justify-center">
            <Button
              type="submit"
              disabled={isSubmitting || isSuccess || !isFormComplete()}
              size="lg"
              className="h-12 min-w-64 text-base font-semibold rounded-lg"
              data-testid="button-submit"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Submitting...
                </>
              ) : isSuccess ? (
                <>
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                  Submitted!
                </>
              ) : (
                "Submit Course for Review"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
