import { useSelector } from "react-redux";
import { LockKeyhole } from "lucide-react";
import UserLogin from "@/components/UserLogin";

export default function AstrologyAccountGate({ children }) {
  const isLoggedIn = useSelector((state) => state.userAuth.isLoggedIn);

  if (isLoggedIn && localStorage.getItem("role_id") === "3") return children;

  return (
    <div className="max-w-2xl rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-7">
      <span className="mb-4 grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-900">
        <LockKeyhole aria-hidden="true" className="size-5" />
      </span>
      <h2 className="text-xl font-bold text-slate-900">Sign in to continue</h2>
      <p className="mb-4 mt-2 text-sm leading-relaxed text-slate-600">Use your Astrotring account to access your birth profile and saved results.</p>
      <UserLogin ele={{ name: "Sign in" }} />
    </div>
  );
}
