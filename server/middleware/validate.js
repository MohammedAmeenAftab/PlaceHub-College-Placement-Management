import { body, param, validationResult } from "express-validator";
import ApiError from "../utils/ApiError.js";
import { DEPARTMENTS, EMPLOYMENT_TYPES, JOB_STATUSES } from "../utils/constants.js";

export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, errors[0].message, errors));
};

export const idParam = (name = "id") => param(name).isMongoId().withMessage("Invalid id");

// f(chain, true) makes the rule optional (used for PUT/update requests)
const f = (chain, optional) => (optional ? chain.optional() : chain);
const blankOk = { values: "falsy" }; // treat "" from HTML forms as "not provided"

const strongPassword = (field, optional = false) => {
  const chain = optional ? body(field).optional(blankOk) : body(field);
  return chain
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[a-z]/)
    .withMessage("Password needs a lowercase letter")
    .matches(/[A-Z]/)
    .withMessage("Password needs an uppercase letter")
    .matches(/\d/)
    .withMessage("Password needs a number");
};

const emailRule = (opt) =>
  f(body("email").trim().toLowerCase().isEmail().withMessage("Valid email is required"), opt);

export const loginRules = [
  body("email").trim().toLowerCase().isEmail().withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

export const changePasswordRules = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  strongPassword("newPassword"),
];

export const profileRules = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty").isLength({ max: 100 }),
  body("phone").optional(blankOk).trim().matches(/^[0-9+\-\s]{7,15}$/).withMessage("Invalid phone number"),
  body("designation").optional().trim().isLength({ max: 100 }),
];

// Student academic / profile fields (shared by register, admin create, student update)
const studentFieldRules = (opt) => [
  f(body("department").isIn(DEPARTMENTS).withMessage(`Department must be one of: ${DEPARTMENTS.join(", ")}`), opt),
  f(body("batch").isInt({ min: 2000, max: 2100 }).withMessage("Batch must be a valid year"), opt),
  body("cgpa").optional(blankOk).isFloat({ min: 0, max: 10 }).withMessage("CGPA must be between 0 and 10"),
  body("backlogs").optional(blankOk).isInt({ min: 0 }).withMessage("Backlogs must be 0 or more"),
  body("tenthPercentage").optional(blankOk).isFloat({ min: 0, max: 100 }).withMessage("10th % must be 0-100"),
  body("twelfthPercentage").optional(blankOk).isFloat({ min: 0, max: 100 }).withMessage("12th % must be 0-100"),
  body("dob").optional(blankOk).isISO8601().withMessage("Invalid date of birth"),
  body("gender").optional(blankOk).isIn(["Male", "Female", "Other"]).withMessage("Invalid gender"),
  body("address").optional().trim().isLength({ max: 300 }),
  body("skills").optional().custom((v) => Array.isArray(v) || typeof v === "string").withMessage("Skills must be a list"),
  body("projects").optional().isArray().withMessage("Projects must be a list"),
  body("projects.*.title").trim().notEmpty().withMessage("Each project needs a title"),
  body("certifications").optional().isArray().withMessage("Certifications must be a list"),
  body("certifications.*.name").trim().notEmpty().withMessage("Each certification needs a name"),
];

const nameRule = (opt) => f(body("name").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }), opt);
const rollRule = (opt) => f(body("rollNumber").trim().notEmpty().withMessage("Roll number is required"), opt);
const phoneRule = body("phone").optional(blankOk).trim().matches(/^[0-9+\-\s]{7,15}$/).withMessage("Invalid phone number");

// Public registration & admin "create student" (role is never read from the body)
export const registerRules = [
  nameRule(false),
  emailRule(false),
  strongPassword("password"),
  rollRule(false),
  phoneRule,
  ...studentFieldRules(false),
];

export const studentUpdateRules = [nameRule(true), phoneRule, ...studentFieldRules(true)];
export const adminStudentUpdateRules = [
  ...studentUpdateRules,
  emailRule(true),
  rollRule(true),
  body("isActive").optional().isBoolean().withMessage("isActive must be true or false"),
];

export const officerRules = (opt = false) => [
  nameRule(opt),
  emailRule(opt),
  strongPassword("password", opt), // on update, blank = keep the current password
  phoneRule,
  body("designation").optional().trim().isLength({ max: 100 }),
  body("isActive").optional().isBoolean(),
];

export const companyRules = (opt = false) => [
  f(body("name").trim().notEmpty().withMessage("Company name is required").isLength({ max: 120 }), opt),
  body("website").optional(blankOk).trim().isURL({ require_protocol: true }).withMessage("Website must be a full URL (https://...)"),
  body("hrEmail").optional(blankOk).trim().isEmail().withMessage("Invalid HR email"),
  body("hrPhone").optional(blankOk).trim().matches(/^[0-9+\-\s]{7,15}$/).withMessage("Invalid HR contact number"),
];

export const jobRules = (opt = false) => [
  f(body("title").trim().notEmpty().withMessage("Job title is required").isLength({ max: 150 }), opt),
  f(body("company").isMongoId().withMessage("A valid company is required"), opt),
  f(body("description").trim().notEmpty().withMessage("Job description is required"), opt),
  f(body("location").trim().notEmpty().withMessage("Job location is required"), opt),
  f(body("packageLpa").isFloat({ min: 0 }).withMessage("Package (LPA) must be 0 or more"), opt),
  f(body("deadline").isISO8601().withMessage("A valid application deadline is required"), opt),
  body("employmentType").optional().isIn(EMPLOYMENT_TYPES).withMessage("Invalid employment type"),
  body("minCgpa").optional().isFloat({ min: 0, max: 10 }).withMessage("Minimum CGPA must be 0-10"),
  body("maxBacklogs").optional().isInt({ min: 0 }).withMessage("Max backlogs must be 0 or more"),
  body("eligibleDepartments").optional().isArray().withMessage("Eligible departments must be a list"),
  body("eligibleDepartments.*").isIn(DEPARTMENTS).withMessage("Invalid department"),
  body("requiredSkills").optional().isArray().withMessage("Required skills must be a list"),
  body("status").optional().isIn(JOB_STATUSES).withMessage("Invalid job status"),
];

export const applyRules = [body("job").isMongoId().withMessage("A valid job is required")];

export const statusRules = [
  body("status")
    .isIn(["Under Review", "Shortlisted", "Selected", "Rejected"])
    .withMessage('Status must be one of: Under Review, Shortlisted, Selected, Rejected (use interview scheduling for "Interview Scheduled")'),
  body("note").optional().trim().isLength({ max: 500 }),
];

export const interviewRules = (opt = false) => [
  f(body("application").isMongoId().withMessage("A valid application is required"), opt),
  f(
    body("scheduledAt")
      .isISO8601()
      .withMessage("A valid interview date/time is required")
      .custom((v) => opt || new Date(v) > new Date())
      .withMessage("Interview must be scheduled in the future"),
    opt
  ),
  body("mode").optional().isIn(["Online", "Offline"]).withMessage("Mode must be Online or Offline"),
  body("location").optional().trim().isLength({ max: 300 }),
  body("round").optional().trim().isLength({ max: 60 }),
  body("status").optional().isIn(["Scheduled", "Completed", "Cancelled"]).withMessage("Invalid interview status"),
  body("result").optional().isIn(["Pending", "Passed", "Failed"]).withMessage("Invalid result"),
  body("feedback").optional().trim().isLength({ max: 1000 }),
];

export const driveRules = (opt = false) => [
  f(body("title").trim().notEmpty().withMessage("Drive title is required"), opt),
  f(body("company").isMongoId().withMessage("A valid company is required"), opt),
  f(body("date").isISO8601().withMessage("A valid drive date is required"), opt),
  body("status").optional().isIn(["Upcoming", "Ongoing", "Completed", "Cancelled"]).withMessage("Invalid status"),
  body("eligibleDepartments").optional().isArray(),
  body("eligibleDepartments.*").isIn(DEPARTMENTS).withMessage("Invalid department"),
];

export const announcementRules = (opt = false) => [
  f(body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 150 }), opt),
  f(body("message").trim().notEmpty().withMessage("Message is required").isLength({ max: 3000 }), opt),
  body("audience").optional().isIn(["All", "Students", "Officers"]).withMessage("Invalid audience"),
  body("isPinned").optional().isBoolean(),
];
