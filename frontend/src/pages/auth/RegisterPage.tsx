import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useGoogleLogin } from "@react-oauth/google";
import api from "@/lib/api";
import logoImg from "@/assets/logo_tran.png";

type RegisterRole = "STUDENT" | "TEACHER";

function RegisterPage() {
  const canRegisterTeacher = import.meta.env.DEV || import.meta.env.VITE_ENABLE_TEACHER_SIGNUP === "true";
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "STUDENT" as RegisterRole,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.currentTarget.id]: e.currentTarget.value,
    });
  };

  const handleGoogleAuth = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      try {
        const response = await api.post("/auth/google", {
          token: codeResponse.access_token,
        });
        localStorage.setItem("access_token", response.data.access_token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        window.dispatchEvent(new Event("auth-changed"));
        navigate("/dashboard");
      } catch (err: any) {
        const message = err?.response?.data?.message || "Google register/login failed";
        console.log("google auth error", err?.response?.status, err?.response?.data, err);
        setError(Array.isArray(message) ? message[0] : message);
      }
    },
    onError: () => {
      setError("Google register/login failed");
    },
    flow: "implicit",
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) {
      return;
    }

    if (!recaptchaToken) {
      setError("Vui long xac nhan reCAPTCHA");
      return;
    }

    if (!formData.fullName || !formData.email || !formData.password) {
      setError("Vui long nhap day du thong tin");
      return;
    }

    if (formData.password.length < 6) {
      setError("Mat khau phai co it nhat 6 ky tu");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Xac nhan mat khau khong khop");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await api.post("/auth/register", {
        email: formData.email,
        password: formData.password,
        name: formData.fullName,
        role: formData.role,
        recaptchaToken,
      });

      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      window.dispatchEvent(new Event("auth-changed"));
      navigate("/dashboard");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Dang ky that bai";
      setError(Array.isArray(message) ? message[0] : message);
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-12rem)] w-full max-w-6xl items-center gap-6 py-8 lg:grid-cols-2 lg:py-12">
      <section className="rounded-3xl border border-blue-200/70 bg-gradient-to-br from-blue-700 to-cyan-600 p-6 text-white shadow-[0_20px_55px_-25px_rgba(3,105,161,0.9)] sm:p-8">
        <img src={logoImg} alt="EduPlatform" className="h-20 w-auto object-contain" />
        <h1 className="mt-5 text-3xl font-extrabold">Start your learning journey</h1>
        <p className="mt-3 text-sm text-blue-100">Create your account to unlock guided learning paths and personalized progress tracking.</p>

        <div className="mt-6 grid gap-3 text-sm">
          <div className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">Weekly learning streak and completion insights</div>
          <div className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">Structured course roadmap from beginner to advanced</div>
          <div className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">AI-assisted support when you get stuck</div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Create account</p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Register in under a minute</h2>
        </div>

        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Full Name
            </label>
            <input id="fullName" type="text" placeholder="Nguyen Van A" onChange={handleChange} value={formData.fullName} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400" required />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email
            </label>
            <input id="email" type="email" placeholder="you@example.com" onChange={handleChange} value={formData.email} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400" required />
          </div>

          <div>
            <label htmlFor="role" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Account Type
            </label>
            <select
              id="role"
              value={formData.role}
              onChange={(e) => {
                const role = e.currentTarget.value as RegisterRole;
                setFormData({
                  ...formData,
                  role,
                });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400">
              <option value="STUDENT">Student</option>
              {canRegisterTeacher && <option value="TEACHER">Teacher</option>}
            </select>
            {!canRegisterTeacher && <p className="mt-1 text-xs text-slate-500">Teacher sign-up is disabled in this environment.</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <input id="password" type={showPassword ? "text" : "password"} placeholder="******" onChange={handleChange} value={formData.password} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-sm text-slate-800 outline-none transition focus:border-blue-400" required />
              <button type="button" className="absolute inset-y-0 right-3 my-auto text-slate-500" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Confirm Password
            </label>
            <div className="relative">
              <input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="******" onChange={handleChange} value={formData.confirmPassword} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-sm text-slate-800 outline-none transition focus:border-blue-400" required />
              <button type="button" className="absolute inset-y-0 right-3 my-auto text-slate-500" onClick={() => setShowConfirmPassword((prev) => !prev)} aria-label={showConfirmPassword ? "Hide password" : "Show password"}>
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-center py-1">
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey="6LdgfrwsAAAAALmJXV3XZrG1VXllHDNboira-Ynz"
              onChange={(token) => {
                setRecaptchaToken(token);
              }}
            />
          </div>

          <button type="submit" className="btn-primary w-full gap-2 py-3" disabled={loading}>
            <UserPlus className="h-4 w-4" />
            {loading ? "Signing up..." : "Sign Up"}
          </button>

          <button type="button" className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400" onClick={() => handleGoogleAuth()}>
            Register with Google
          </button>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">
              Sign in here
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}

export default RegisterPage;
