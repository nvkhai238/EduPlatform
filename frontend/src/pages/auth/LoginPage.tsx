import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useGoogleLogin } from "@react-oauth/google";
import api from "@/lib/api";
import logoImg from "@/assets/logo_tran.png";
import ReCAPTCHA from "react-google-recaptcha";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleAuth = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      try {
        console.log("google access_token", codeResponse.access_token?.slice(0, 20), codeResponse.access_token?.length);
        const response = await api.post("/auth/google", {
          token: codeResponse.access_token,
        });

        localStorage.setItem("access_token", response.data.access_token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        window.dispatchEvent(new Event("auth-changed"));
        navigate("/dashboard");
      } catch (err: any) {
        const message = err?.response?.data?.message || "Google login failed";
        console.log("google auth error", err?.response?.status, err?.response?.data, err);
        setError(Array.isArray(message) ? message[0] : message);
      }
    },
    onError: () => {
      setError("Google login failed");
    },
    flow: "implicit",
  });

  const handleSignin = async () => {
    try {
      if (loading) {
        return;
      }

      if (!email || !password) {
        setError("Wrong email or password");
        return;
      }

      if (!recaptchaToken) {
        setError("Vui long xac nhan reCAPTCHA");
        return;
      }

      setError(null);
      setLoading(true);

      const response = await api.post("/auth/login", { email, password });
      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      window.dispatchEvent(new Event("auth-changed"));
      navigate("/dashboard");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Wrong email or password";
      setError(Array.isArray(message) ? message[0] : message);
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-12rem)] w-full max-w-5xl items-center gap-6 py-8 lg:grid-cols-2 lg:py-12">
      <section className="order-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:order-1">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Welcome back</p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Sign in to continue learning</h1>
          <p className="mt-2 text-sm text-slate-600">Track your lessons, continue unfinished videos, and monitor course progress.</p>
        </div>

        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email
            </label>
            <input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none ring-0 transition focus:border-blue-400" />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <input id="password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-sm text-slate-800 outline-none transition focus:border-blue-400" />
              <button type="button" className="absolute inset-y-0 right-3 my-auto text-slate-500" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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

          <button type="button" className="btn-primary w-full gap-2 py-3" onClick={handleSignin}>
            <LogIn className="h-4 w-4" />
            Sign In
          </button>

          <button type="button" className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400" onClick={() => handleGoogleAuth()}>
            Continue with Google
          </button>

          <p className="text-center text-sm text-slate-600">
            No account yet?{" "}
            <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-800">
              Create one for free
            </Link>
          </p>
        </div>
      </section>

      <section className="order-1 rounded-3xl border border-blue-200/70 bg-gradient-to-br from-sky-500 to-blue-700 p-6 text-white shadow-[0_20px_55px_-25px_rgba(3,105,161,0.9)] sm:p-8 lg:order-2">
        <img src={logoImg} alt="EduPlatform" className="h-20 w-auto object-contain" />
        <h2 className="mt-5 text-2xl font-bold">Keep your momentum every week</h2>
        <p className="mt-3 text-sm text-blue-100">Access your enrolled courses, continue exactly where you left off, and complete milestones with confidence.</p>

        <ul className="mt-6 space-y-2 text-sm text-blue-50">
          <li className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">Personalized dashboard and progress tracking</li>
          <li className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">Structured video paths with checkpoints</li>
          <li className="rounded-lg border border-white/25 bg-white/10 px-3 py-2">Fast resume from your latest lesson</li>
        </ul>
      </section>
    </div>
  );
}
