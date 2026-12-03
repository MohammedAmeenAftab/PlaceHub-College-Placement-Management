// Usage:
//   npm run seed              -> creates the admin account from .env (safe to re-run)
//   npm run seed:demo         -> admin + demo officer, students, companies, jobs, applications
//   npm run seed:reset        -> WIPES the database, then seeds demo data again (dev only)
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Student from "../models/Student.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import PlacementDrive from "../models/PlacementDrive.js";
import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import File from "../models/File.js";
import { syncPlacement } from "../services/student.service.js";

const demo = process.argv.includes("--demo");
const reset = process.argv.includes("--reset");
const day = 24 * 60 * 60 * 1000;
const inDays = (n) => new Date(Date.now() + n * day);

const DEMO = {
  officer: { name: "Priya Sharma", email: "officer@college.edu", password: "Officer@123", designation: "Placement Officer", phone: "9876500001" },
  studentPassword: "Student@123",
};

const ensureAdmin = async () => {
  const { ADMIN_NAME = "System Admin", ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env");
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) return console.log(`Admin already exists: ${ADMIN_EMAIL}`);
  await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
  console.log(`Admin created: ${ADMIN_EMAIL}`);
};

const seedDemo = async () => {
  if (await User.findOne({ email: DEMO.officer.email })) {
    console.log("Demo data already exists. Run `npm run seed:reset` to rebuild it.");
    return;
  }
  const admin = await User.findOne({ role: "admin" });
  const officer = await User.create({ ...DEMO.officer, role: "officer" });

  const students = [
    ["Aarav Mehta", "student@college.edu", "21CS001", "CSE", 8.9, 0],
    ["Diya Nair", "diya@college.edu", "21CS002", "CSE", 9.2, 0],
    ["Rohan Gupta", "rohan@college.edu", "21IT001", "IT", 7.8, 1],
    ["Sneha Iyer", "sneha@college.edu", "21EC001", "ECE", 8.1, 0],
    ["Karthik Raj", "karthik@college.edu", "21EC002", "ECE", 6.4, 2],
    ["Ananya Das", "ananya@college.edu", "21ME001", "MECH", 7.2, 0],
    ["Vikram Singh", "vikram@college.edu", "21EE001", "EEE", 8.4, 0],
    ["Meera Joshi", "meera@college.edu", "21AD001", "AIDS", 9.0, 0],
  ];
  const docs = [];
  for (const [name, email, rollNumber, department, cgpa, backlogs] of students) {
    const user = await User.create({ name, email, password: DEMO.studentPassword, role: "student", phone: "98765" + Math.floor(10000 + Math.random() * 89999) });
    docs.push(
      await Student.create({
        user: user._id, rollNumber, department, batch: 2025, cgpa, backlogs,
        gender: "Other", tenthPercentage: 88, twelfthPercentage: 85,
        skills: ["JavaScript", "React", "Node.js", "MongoDB"].slice(0, 2 + (cgpa > 8 ? 2 : 0)),
      })
    );
  }

  const companies = await Company.insertMany(
    [
      ["TechNova Solutions", "Software", "Bengaluru", "https://technova.example.com", "Product engineering company building SaaS platforms."],
      ["CloudPeak Systems", "Cloud Computing", "Hyderabad", "https://cloudpeak.example.com", "Cloud infrastructure and DevOps services."],
      ["Voltix Electronics", "Electronics", "Chennai", "https://voltix.example.com", "Embedded systems and consumer electronics."],
      ["BuildRight Engineering", "Construction", "Pune", "https://buildright.example.com", "Mechanical and civil engineering projects."],
    ].map(([name, industry, location, website, description], i) => ({
      name, industry, location, website, description,
      hrName: `HR ${i + 1}`, hrEmail: `hr${i + 1}@${name.split(" ")[0].toLowerCase()}.example.com`, hrPhone: `99000000${i + 1}0`,
      createdBy: officer._id,
    }))
  );

  const jobs = await Job.insertMany([
    { title: "Software Engineer", company: companies[0]._id, description: "Build and ship features on our SaaS platform.", requiredSkills: ["JavaScript", "React", "Node.js"], location: "Bengaluru", employmentType: "Full-time", minCgpa: 7.5, eligibleDepartments: ["CSE", "IT", "AIDS"], maxBacklogs: 0, packageLpa: 12, deadline: inDays(20) },
    { title: "Cloud Engineer", company: companies[1]._id, description: "Design and operate cloud infrastructure.", requiredSkills: ["AWS", "Linux", "Docker"], location: "Hyderabad", employmentType: "Full-time", minCgpa: 7.0, eligibleDepartments: ["CSE", "IT", "ECE"], maxBacklogs: 1, packageLpa: 9, deadline: inDays(15) },
    { title: "Embedded Systems Engineer", company: companies[2]._id, description: "Firmware development for IoT devices.", requiredSkills: ["C", "Embedded C", "RTOS"], location: "Chennai", employmentType: "Full-time", minCgpa: 6.5, eligibleDepartments: ["ECE", "EEE"], maxBacklogs: 2, packageLpa: 6.5, deadline: inDays(25) },
    { title: "Graduate Engineer Trainee", company: companies[3]._id, description: "Site and design engineering trainee programme.", requiredSkills: ["AutoCAD"], location: "Pune", employmentType: "Full-time", minCgpa: 6.0, eligibleDepartments: ["MECH", "CIVIL"], maxBacklogs: 2, packageLpa: 4.5, deadline: inDays(30) },
    { title: "Software Intern", company: companies[0]._id, description: "6-month internship with a pre-placement offer.", requiredSkills: ["JavaScript"], location: "Remote", employmentType: "Internship", minCgpa: 7.0, eligibleDepartments: [], maxBacklogs: 1, packageLpa: 4, deadline: inDays(10) },
  ].map((j) => ({ ...j, createdBy: officer._id })));

  const apply = async (student, job, steps) => {
    const app = new Application({ job: job._id, student: student._id, history: [{ status: "Applied", note: "Application submitted", changedBy: student.user }] });
    for (const status of steps) {
      app.status = status;
      app.history.push({ status, changedBy: officer._id });
      if (status === "Selected") app.selectedAt = new Date(Date.now() - Math.floor(Math.random() * 90) * day);
    }
    await app.save();
    return app;
  };

  const [aarav, diya, rohan, sneha, , , vikram, meera] = docs;
  await apply(aarav, jobs[0], ["Under Review", "Shortlisted"]);
  const diyaApp = await apply(diya, jobs[0], ["Under Review", "Shortlisted", "Interview Scheduled", "Selected"]);
  await apply(rohan, jobs[1], ["Under Review"]);
  await apply(sneha, jobs[2], ["Under Review", "Shortlisted", "Interview Scheduled", "Selected"]);
  await apply(sneha, jobs[1], ["Rejected"]);
  await apply(vikram, jobs[2], ["Applied"]);
  const meeraApp = await apply(meera, jobs[1], ["Under Review", "Shortlisted", "Interview Scheduled"]);
  await apply(aarav, jobs[4], ["Applied"]);
  for (const s of docs) await syncPlacement(s._id);
  await Job.updateOne({ _id: jobs[0]._id }, { resultsPublished: true });

  await Interview.create({ application: meeraApp._id, job: jobs[1]._id, student: meera._id, scheduledAt: inDays(3), mode: "Online", location: "https://meet.example.com/cloudpeak-r1", round: "Technical", scheduledBy: officer._id });
  await Interview.create({ application: diyaApp._id, job: jobs[0]._id, student: diya._id, scheduledAt: inDays(-5), mode: "Offline", location: "Seminar Hall A", round: "HR", status: "Completed", result: "Passed", scheduledBy: officer._id });

  await PlacementDrive.create({ title: "TechNova Campus Drive 2025", company: companies[0]._id, date: inDays(12), venue: "Main Auditorium", description: "On-campus drive for CSE/IT/AIDS students.", eligibleDepartments: ["CSE", "IT", "AIDS"], createdBy: officer._id });
  await Announcement.create({ title: "Placement season begins", message: "Please complete your profile and upload your resume before applying to any drive.", audience: "All", isPinned: true, createdBy: admin._id });
  await Announcement.create({ title: "Resume workshop", message: "A resume-building workshop is scheduled for this Friday at 3 PM in Seminar Hall B.", audience: "Students", createdBy: officer._id });
  await Notification.create({ user: aarav.user, title: "Welcome to PlaceHub", message: "Complete your profile to improve your chances.", type: "info" });

  console.log("\nDemo data created.\n  Admin:   " + process.env.ADMIN_EMAIL + " / " + process.env.ADMIN_PASSWORD);
  console.log(`  Officer: ${DEMO.officer.email} / ${DEMO.officer.password}`);
  console.log(`  Student: student@college.edu / ${DEMO.studentPassword}   (all demo students share this password)`);
};

const run = async () => {
  if (reset && process.env.NODE_ENV === "production") throw new Error("Refusing to reset a production database");
  await connectDB();
  if (reset) {
    await Promise.all([User, Student, Company, Job, Application, Interview, PlacementDrive, Announcement, Notification, File].map((m) => m.deleteMany({})));
    console.log("Database cleared.");
  }
  await ensureAdmin();
  if (demo || reset) await seedDemo();
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
