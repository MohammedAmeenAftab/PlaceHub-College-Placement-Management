import {
  FiHome, FiUsers, FiUserCheck, FiBriefcase, FiLayers, FiFileText, FiCalendar,
  FiFlag, FiVolume2, FiAward, FiBarChart2, FiUser, FiSettings,
} from "react-icons/fi";

const item = (to, label, icon) => ({ to, label, icon });

const staff = (role) => [
  item(`/${role}/dashboard`, "Dashboard", FiHome),
  item(`/${role}/students`, "Students", FiUsers),
  ...(role === "admin" ? [item("/admin/officers", "Placement officers", FiUserCheck)] : []),
  item(`/${role}/companies`, "Companies", FiBriefcase),
  item(`/${role}/jobs`, "Jobs", FiLayers),
  item(`/${role}/applications`, "Applications", FiFileText),
  item(`/${role}/interviews`, "Interviews", FiCalendar),
  item(`/${role}/drives`, "Placement drives", FiFlag),
  item(`/${role}/announcements`, "Announcements", FiVolume2),
  item(`/${role}/results`, "Results", FiAward),
  item(`/${role}/reports`, "Reports", FiBarChart2),
  item(`/${role}/profile`, "My account", FiUser),
];

export const NAV = {
  admin: staff("admin"),
  officer: staff("officer"),
  student: [
    item("/student/dashboard", "Dashboard", FiHome),
    item("/student/profile", "My profile", FiUser),
    item("/student/jobs", "Jobs", FiLayers),
    item("/student/companies", "Companies", FiBriefcase),
    item("/student/applications", "My applications", FiFileText),
    item("/student/interviews", "Interviews", FiCalendar),
    item("/student/drives", "Placement drives", FiFlag),
    item("/student/results", "Results", FiAward),
    item("/student/announcements", "Announcements", FiVolume2),
    item("/student/settings", "Settings", FiSettings),
  ],
};

export const ROLE_LABEL = { admin: "Administrator", officer: "Placement officer", student: "Student" };
