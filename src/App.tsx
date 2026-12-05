import { lazy, ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import AppLayout from "./components/layout/AppLayout";
import Login, { Forgot } from "./pages/Login";

const L = (f: () => Promise<any>) => lazy(f);
const Dashboard = L(() => import("./pages/Dashboard")); const Courses = L(() => import("./pages/Courses")); const CourseForm = L(() => import("./pages/CourseForm"));
const Structure = L(() => import("./pages/Structure")); const Students = L(() => import("./pages/Students")); const Enrollments = L(() => import("./pages/Enrollments"));
const Collections = (n: string) => L(() => import("./pages/Collections").then((m) => ({ default: m[n] })));
const Categories = Collections("Categories"), Social = Collections("Social"), Announcements = Collections("Announcements"), Testimonials = Collections("Testimonials");
const Homepage = L(() => import("./pages/Homepage")); const Settings = L(() => import("./pages/SettingsPage")); const Contacts = L(() => import("./pages/Contacts"));
const Analytics = L(() => import("./pages/Analytics")); const Staff = L(() => import("./pages/Staff")); const Notifs = L(() => import("./pages/Notifications"));
const Media = L(() => import("./pages/Media")); const Payments = L(() => import("./pages/Payments")); const System = L(() => import("./pages/System")); const Profile = L(() => import("./pages/Profile"));

const Screen = ({ children }: { children: ReactNode }) => <div className="min-h-dvh grid place-items-center p-6 text-center"><div className="max-w-sm">{children}</div></div>;
export const Loading = () => <Screen><div className="mx-auto h-12 w-12 rounded-2xl bg-navy grid place-items-center text-white font-bold animate-pulse">T</div><p className="mt-4 text-sm text-slate-500">Checking your session...</p></Screen>;
function Forbidden() { return <div className="card p-10 text-center max-w-md mx-auto mt-10"><ShieldAlert className="mx-auto text-amber-500" /><h1 className="h-page mt-3 !text-xl">Your role cannot open this section</h1><p className="text-sm text-slate-500 mt-1">Ask a Super Admin if you need access.</p></div>; }
const Gate = ({ m, children }: { m: string; children: ReactNode }) => (useAuth().can(m) ? <>{children}</> : <Forbidden />);

export default function App() {
  const { user, loading, isAdmin, enabled, logout } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Routes><Route path="/forgot" element={<Forgot />} /><Route path="*" element={<Login />} /></Routes>;
  if (!isAdmin || !enabled) return <Screen><ShieldAlert className="mx-auto text-red-500" size={36} /><h1 className="h-page mt-3">{isAdmin ? "Account disabled" : "Not authorized"}</h1>
    <p className="text-sm text-slate-500 mt-2">{isAdmin ? "A Super Admin has disabled this staff account." : `${user.email} is not an administrator. Admin access is granted only by a Super Admin.`}</p><button className="btn-primary mt-5" onClick={logout}><LogOut size={16} /> Sign out</button></Screen>;
  const g = (m: string, el: ReactNode) => <Gate m={m}>{el}</Gate>;
  return (
    <Routes><Route element={<AppLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="courses" element={g("courses", <Courses />)} /><Route path="courses/new" element={g("courses", <CourseForm />)} /><Route path="courses/:courseId" element={g("courses", <CourseForm />)} />
      <Route path="structure" element={g("structure", <Structure />)} /><Route path="categories" element={g("categories", <Categories />)} />
      <Route path="students" element={g("students", <Students />)} /><Route path="enrollments" element={g("enrollments", <Enrollments />)} />
      <Route path="homepage" element={g("homepage", <Homepage />)} /><Route path="social" element={g("social", <Social />)} />
      <Route path="announcements" element={g("announcements", <Announcements />)} /><Route path="testimonials" element={g("testimonials", <Testimonials />)} />
      <Route path="contacts" element={g("contacts", <Contacts />)} /><Route path="analytics" element={g("analytics", <Analytics />)} />
      <Route path="media" element={g("media", <Media />)} /><Route path="payments" element={g("payments", <Payments />)} />
      <Route path="staff" element={g("staff", <Staff />)} /><Route path="settings" element={g("settings", <Settings />)} /><Route path="system" element={g("system", <System />)} />
      <Route path="notifications" element={<Notifs />} /><Route path="profile" element={<Profile />} /><Route path="*" element={<Navigate to="/" replace />} />
    </Route></Routes>
  );
}
