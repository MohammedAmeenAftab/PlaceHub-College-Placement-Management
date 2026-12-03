import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiChevronDown, FiLogOut, FiUser, FiSettings } from "react-icons/fi";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import useClickOutside from "../../hooks/useClickOutside";
import { Avatar } from "../ui/Badges";
import { ROLE_LABEL } from "../../layouts/navConfig";

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));

  const profilePath = user.role === "student" ? "/student/profile" : `/${user.role}/profile`;
  const settingsPath = user.role === "student" ? "/student/settings" : `/${user.role}/profile`;

  const onLogout = async () => {
    await logout();
    toast.success("Logged out");
    navigate("/login");
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100" aria-haspopup="menu" aria-expanded={open}>
        <Avatar name={user.name} photo={user.photo} />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-slate-800">{user.name}</span>
          <span className="block text-xs text-slate-500">{ROLE_LABEL[user.role]}</span>
        </span>
        <FiChevronDown className="hidden text-slate-400 sm:block" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link to={profilePath} onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><FiUser /> My profile</Link>
          <Link to={settingsPath} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><FiSettings /> Password and security</Link>
          <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"><FiLogOut /> Log out</button>
        </div>
      )}
    </div>
  );
}
