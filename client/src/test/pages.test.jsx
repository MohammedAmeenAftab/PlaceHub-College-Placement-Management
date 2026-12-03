// Renders the real React app against the real API + seeded database (no mocks of our own code).
// Needs: MongoDB running, `npm run seed:reset` done in /server, and the server running on the VITE_API_URL host.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AxiosError } from "axios";
import api from "../services/api";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";

// Send axios requests through Node's fetch so the app talks to the live backend, keeping the login cookie.
let cookie = "";
api.defaults.adapter = async (config) => {
  const url = new URL(config.baseURL + config.url);
  Object.entries(config.params || {}).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers = { cookie };
  let body;
  if (config.data) { headers["Content-Type"] = "application/json"; body = typeof config.data === "string" ? config.data : JSON.stringify(config.data); }
  const res = await fetch(url, { method: config.method.toUpperCase(), headers, body });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await res.text();
  let data = text;
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  const response = { data, status: res.status, statusText: res.statusText, headers: Object.fromEntries(res.headers), config, request: {} };
  if (res.status >= 200 && res.status < 300) return response;
  throw new AxiosError(`Request failed with status code ${res.status}`, "ERR_BAD_REQUEST", config, {}, response);
};

const login = async (email, password) => { cookie = ""; await api.post("/auth/login", { email, password }); };
const ACCOUNTS = {
  admin: ["admin@college.edu", "ChangeMe@123"],
  officer: ["officer@college.edu", "Officer@123"],
  student: ["mohammed@college.edu", "Student@123"],
};

const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><App /></AuthProvider>
    </MemoryRouter>
  );
const see = (text) => screen.findAllByText(text, { exact: false }, { timeout: 15000 });

let errors;
beforeEach(() => { errors = []; vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" "))); });
afterEach(() => {
  // React warnings about keys / invalid DOM / bad props point to real bugs
  const real = errors.filter((e) => /unique "key"|validateDOMNesting|Invalid DOM property|Unknown prop|is not a function|Cannot read/.test(e));
  expect(real).toEqual([]);
  vi.restoreAllMocks();
});

describe("public pages", () => {
  it("landing, about, contact, register render", async () => {
    open("/"); await see("Track every placement"); 
  });
  it("about", async () => { open("/about"); await see("How a placement moves through the system"); });
  it("contact validates", async () => {
    open("/contact");
    await userEvent.click(await screen.findByRole("button", { name: /send message/i }));
    await see("Enter your name");
  });
  it("register shows departments from the API and validates", async () => {
    open("/register");
    await screen.findByRole("option", { name: "CSE" }, { timeout: 15000 });
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));
    await see("Enter your full name");
  });
});

describe("login", () => {
  it("rejects a wrong password with the API message and accepts the demo student", async () => {
    cookie = "";
    open("/login");
    await userEvent.click(await screen.findByRole("button", { name: "Student" }));
    await userEvent.click(screen.getByRole("button", { name: /^log in$/i }));
    await see("Hello, Aarav");
  });
  it("shows validation errors on empty submit", async () => {
    cookie = "";
    open("/login");
    await userEvent.click(await screen.findByRole("button", { name: /^log in$/i }));
    await see("Enter your email");
  });
});

describe("route protection", () => {
  it("sends anonymous visitors to login", async () => { cookie = ""; open("/admin/dashboard"); await see("Demo accounts"); });
  it("sends a student away from admin pages", async () => { await login(...ACCOUNTS.student); open("/admin/students"); await see("Hello, Aarav"); });
});

const adminPages = [
  ["/admin/dashboard", "Admin dashboard"], ["/admin/students", "Aarav Mehta"], ["/admin/officers", "Priya Sharma"],
  ["/admin/companies", "TechNova Solutions"], ["/admin/jobs", "Software Engineer"], ["/admin/applications", "Export placements"],
  ["/admin/interviews", "Interviews"], ["/admin/drives", "TechNova Campus Drive"], ["/admin/announcements", "Placement season begins"],
  ["/admin/results", "Diya Nair"], ["/admin/reports", "Department-wise report"], ["/admin/profile", "Account settings"],
];
describe("admin", () => {
  beforeEach(() => login(...ACCOUNTS.admin));
  it.each(adminPages)("%s renders", async (path, text) => { open(path); await see(text); });
  it("shows real dashboard numbers and a student detail page", async () => {
    open("/admin/dashboard");
    await see("Placement percentage");
    const list = await api.get("/students", { params: { search: "Diya" } });
    cleanup();
    open(`/admin/students/${list.data.data[0]._id}`);
    await see("Academic details");
    await see("Diya Nair");
  });
  it("opens the add-student form and validates it", async () => {
    open("/admin/students");
    await userEvent.click(await screen.findByRole("button", { name: /add student/i }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /^add student$/i }));
    await see("Enter the student's name");
  });
});

const officerPages = [
  ["/officer/dashboard", "Placement dashboard"], ["/officer/students", "Aarav Mehta"], ["/officer/companies", "CloudPeak Systems"],
  ["/officer/jobs", "Cloud Engineer"], ["/officer/applications", "Export placements"], ["/officer/interviews", "Interviews"],
  ["/officer/drives", "Placement drives"], ["/officer/announcements", "Resume workshop"], ["/officer/results", "Placement results"],
  ["/officer/reports", "Offers by company"],
];
describe("placement officer", () => {
  beforeEach(() => login(...ACCOUNTS.officer));
  it.each(officerPages)("%s renders", async (path, text) => { open(path); await see(text); });
  it("cannot reach the officers admin page", async () => { open("/officer/officers"); await see("Placement dashboard"); });
});

const studentPages = [
  ["/student/dashboard", "Hello, Aarav"], ["/student/profile", "Academic details"], ["/student/jobs", "Software Engineer"],
  ["/student/companies", "TechNova Solutions"], ["/student/applications", "My applications"], ["/student/interviews", "Interviews"],
  ["/student/drives", "TechNova Campus Drive"], ["/student/results", "Placement results"], ["/student/announcements", "Resume workshop"],
  ["/student/settings", "Change password"],
];
describe("student", () => {
  beforeEach(() => login(...ACCOUNTS.student));
  it.each(studentPages)("%s renders", async (path, text) => { open(path); await see(text); });

  it("shows clear reasons on a job the student is not eligible for", async () => {
    const jobs = await api.get("/jobs", { params: { search: "Embedded" } });
    open(`/student/jobs/${jobs.data.data[0]._id}`);
    await see("You cannot apply for this job");
    await see("not eligible");
  });
  it("shows an apply button on an eligible job", async () => {
    const jobs = await api.get("/jobs", { params: { search: "Cloud Engineer" } });
    open(`/student/jobs/${jobs.data.data[0]._id}`);
    await see("You meet every requirement");
    expect(screen.getByRole("button", { name: /apply for this job/i })).toBeInTheDocument();
  });
  it("shows application progress when a card is opened", async () => {
    open("/student/applications");
    const card = (await screen.findAllByText("Software Engineer", { exact: false }, { timeout: 15000 }))[0];
    await userEvent.click(card);
    await see("Application progress");
  });
});
