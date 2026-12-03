import { useRef, useState } from "react";
import { FiCamera } from "react-icons/fi";
import { toast } from "sonner";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Avatar } from "./ui/Badges";
import { Spinner } from "./ui/Feedback";
import { errMsg } from "../utils/format";

export default function PhotoUploader({ onUploaded }) {
  const { user, refresh } = useAuth();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Photo must be a JPG, PNG or WebP image");
    if (file.size > 2 * 1024 * 1024) return toast.error("Photo must be smaller than 2 MB");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      await api.post("/auth/photo", fd);
      await refresh();
      onUploaded?.();
      toast.success("Profile photo updated");
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="relative h-24 w-24 shrink-0">
      <Avatar name={user.name} photo={user.photo} size="h-24 w-24" text="text-3xl" />
      <button type="button" onClick={() => input.current.click()} disabled={busy}
        className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white shadow hover:bg-brand-700" aria-label="Change profile photo">
        {busy ? <Spinner className="h-4 w-4" /> : <FiCamera />}
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} />
    </div>
  );
}
