import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import Landing from "./pages/Landing";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import AdminDashboard from "./pages/admin/AdminDashboard";
import OfficerDashboard from "./pages/officer/OfficerDashboard";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentProfile from "./pages/student/StudentProfile";
import StudentsPage from "./pages/manage/StudentsPage";
import StudentDetail from "./pages/manage/StudentDetail";
import OfficersPage from "./pages/manage/OfficersPage";
import CompaniesPage from "./pages/manage/CompaniesPage";
import CompanyDetail from "./pages/manage/CompanyDetail";
import JobsPage from "./pages/manage/JobsPage";
import JobDetail from "./pages/manage/JobDetail";
import ApplicationsPage from "./pages/manage/ApplicationsPage";
import MyApplications from "./pages/manage/MyApplications";
import InterviewsPage from "./pages/manage/InterviewsPage";
import DrivesPage from "./pages/manage/DrivesPage";
import AnnouncementsPage from "./pages/manage/AnnouncementsPage";
import ResultsPage from "./pages/manage/ResultsPage";
import ReportsPage from "./pages/manage/ReportsPage";
import AccountSettings from "./pages/manage/AccountSettings";

// Same URL ("applications") shows a different screen depending on the role
const Applications = () => (useAuth().user.role === "student" ? <MyApplications /> : <ApplicationsPage />);

// Unknown URL inside a role area: go back to that role's dashboard
const RoleHome = () => <Navigate to={`/${useAuth().user.role}/dashboard`} replace />;

// Pages every role can open (each page adapts its buttons to the role)
const common = (
  <>
    <Route path="companies" element={<CompaniesPage />} />
    <Route path="companies/:id" element={<CompanyDetail />} />
    <Route path="jobs" element={<JobsPage />} />
    <Route path="jobs/:id" element={<JobDetail />} />
    <Route path="applications" element={<Applications />} />
    <Route path="interviews" element={<InterviewsPage />} />
    <Route path="drives" element={<DrivesPage />} />
    <Route path="announcements" element={<AnnouncementsPage />} />
    <Route path="results" element={<ResultsPage />} />
  </>
);

const staffOnly = (
  <>
    <Route path="students" element={<StudentsPage />} />
    <Route path="students/:id" element={<StudentDetail />} />
    <Route path="reports" element={<ReportsPage />} />
    <Route path="profile" element={<AccountSettings />} />
  </>
);

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/admin" element={<ProtectedRoute roles={["admin"]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="officers" element={<OfficersPage />} />
          {staffOnly}
          {common}
          <Route path="*" element={<RoleHome />} />
        </Route>
      </Route>

      <Route path="/officer" element={<ProtectedRoute roles={["officer"]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<OfficerDashboard />} />
          {staffOnly}
          {common}
          <Route path="*" element={<RoleHome />} />
        </Route>
      </Route>

      <Route path="/student" element={<ProtectedRoute roles={["student"]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="settings" element={<AccountSettings />} />
          {common}
          <Route path="*" element={<RoleHome />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
