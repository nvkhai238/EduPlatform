import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-3xl items-center justify-center py-12">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">404 error</p>
        <h1 className="mt-3 text-4xl font-extrabold text-slate-900 sm:text-5xl">Page not found</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-slate-600 sm:text-base">The page you are looking for may have been moved, renamed, or is temporarily unavailable.</p>
        <Link to="/" className="btn-primary mt-6">
          Return to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
