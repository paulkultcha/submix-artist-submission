# Course Submission Form - Compact Design Guidelines

## Design Principles
- **Progressive Disclosure**: Logical sections without overwhelming users
- **Immediate Feedback**: Real-time validation, character counts, clear errors
- **Accessibility First**: Proper labels, focus states, keyboard navigation
- **Professional Trust**: Clean layout for music educators

---

## Typography

### Font Stack
Match existing Submix.io fonts (modern sans-serif primary, monospace for counters)

### Type Scale
- Page Title: `2.5rem` (40px), weight 700
- Section Headers: `1.5rem` (24px), weight 600
- Field Labels: `0.875rem` (14px), weight 600, uppercase
- Input Text: `1rem` (16px), weight 400
- Helper Text/Counter: `0.75rem` (12px), weight 400-500
- Buttons: `1rem` (16px), weight 600

---

## Layout

### Spacing (Tailwind units)
- Micro (related elements): `4` (16px)
- Fields: `6` (24px)
- Sections: `12` (48px)
- Container padding: `8` mobile, `16` desktop

### Grid Structure
- Container: `max-w-3xl` (768px) centered
- Two-column: `grid grid-cols-1 md:grid-cols-2 gap-6` for paired fields
- Default: Single column, mobile-first

### Form Sections
1. **Header**: Logo (`h-12`), title, subtitle - `py-12`
2. **Form Container**: `rounded-lg`, `p-8` mobile/`p-12` desktop, `shadow-lg`
3. **Field Groups** (dividers with `my-12`):
   - Instructor Information (Fields 1-3)
   - Course Details (4-6)
   - Course Settings (7-9)
   - Format & Schedule (10-16)
   - Pricing & Payment (17-18)
   - Media Assets (19-21)

---

## Components

### Text Inputs
- Label: `mb-2` above input
- Dimensions: `h-12`, `px-4`, `border-2`, `rounded-md`
- Character counter: Right-aligned below, `mt-1`, format "X of Y Character Limit"
- Visual feedback at 90%+ limit

**States:**
- Focus: Enhanced border, remove placeholder
- Error: Red border, error message below counter
- Disabled: 40% opacity, `cursor-not-allowed`

### Textareas
- Height: `h-32` short, `h-48` long descriptions
- Allow vertical resize: `resize-y`
- Same styling as text inputs

### Dropdowns
- Dimensions: `h-12`, chevron right (`pr-10`)
- Panel: Full width, `max-h-60` with scroll
- Options: `py-2 px-4`, hover state
- Arrow key navigation enabled

### Radio Buttons (Course Format)
- Layout: `flex gap-6` horizontal
- Each option: `flex items-center gap-2`
- Radio: `w-5 h-5`
- Spacing to dependent fields: `mt-6`

### Checkboxes (Days of Week)
- Layout: `grid grid-cols-2 md:grid-cols-4 gap-4`
- Style: Button-style with checkmark
- Height: `h-12`
- Visual feedback when limit reached

### Numeric Inputs
- Width: `w-24` (2-digit), `w-32` (3-digit)
- Text: `text-center`
- Currency: `w-48`, dollar prefix, format `$XXXX.XX`
- Input mode numeric for mobile

### Date & Time Pickers
- Calendar: Inline dropdown, `w-full max-w-sm`, 7×6 grid
- Disabled dates: 30% opacity, no hover
- Time: Two dropdowns - Hour/Min (`w-32`) | Timezone (`w-64`)
- Format: 24-hour, 15-min increments

### Image Uploads
- Container: `border-2 border-dashed`, `h-48` min
- Preview: `h-32 w-32` (square) or 16:9 (course page)
- Remove button: Top-right of preview
- Requirements: Always visible below upload
- Drag-and-drop with hover state

**Three Zones:**
- Instructor Image: Square (1:1)
- Course Hero: Square (1:1)
- Course Page: Rectangle (16:9)

### Conditional Fields (Multiple Classes)
- Wrapper: `mt-8` from trigger
- Disabled: `opacity-50 pointer-events-none`
- Transition: `transition-opacity duration-200`

### Submit Button
- Dimensions: Full width mobile, `w-auto min-w-64` desktop
- Height: `h-14`
- Text: "Submit Course for Review"
- Position: Centered, `mt-12`
- States: Loading (spinner + "Submitting..."), Success (checkmark + "Submitted!")

---

## Validation & Errors

### Field-Level
- Position: Below field, `mt-1`
- Format: Icon + specific text (e.g., "Image must be 280×280 pixels")

### Form-Level
- Sticky bar: `fixed top-0 w-full`
- Lists missing required fields
- Click-to-jump functionality
- Appears on incomplete submit

---

## Responsive Breakpoints

**Mobile (<768px):**
- Single column, `p-6`, `my-8` sections, full-width button

**Tablet (768-1024px):**
- Two-column paired fields, `p-10`

**Desktop (>1024px):**
- `max-w-3xl` maintained, `p-12`, side-by-side time pickers

---

## Animations
Minimal, purposeful only:
- Field focus: `transition-colors duration-150`
- Errors: `transition-all duration-200`
- Conditional fields: `transition-opacity duration-200`
- Submit spinner: Rotation only

---

## Accessibility Checklist
- `<label>` for all fields
- `aria-describedby` for errors
- `aria-required="true"` for required fields
- Visible focus outlines
- Logical tab order
- Keyboard-accessible uploads/dropdowns
- Screen reader error announcements
- Skip-to-error functionality

---

## Visual Hierarchy
- Submix Stacked Logo (header, no hero image)
- Clear section dividers (`border-t`)
- Prominent submit button
- Progressive form flow top-to-bottom