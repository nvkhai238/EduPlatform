import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout() {
  const { pathname } = useLocation();
  const isLearningWorkspace = pathname.startsWith("/learn/");
  const isAIWorkspace = pathname === "/ai-assistant";
  const isStudioWorkspace = pathname.startsWith("/studio");
  const isWorkspace = isLearningWorkspace || isAIWorkspace || isStudioWorkspace;

  return (
    <div className={`app-shell flex min-h-screen flex-col ${isWorkspace ? "workspace-shell" : ""}`}>
      <Navbar />
      <main className={`min-w-0 flex-1 ${isWorkspace ? "workspace-main" : "px-4 pb-12 pt-8 sm:px-6 lg:px-8"}`}>
        {isWorkspace ? <Outlet /> : <div className="mx-auto w-full max-w-7xl"><Outlet /></div>}
      </main>
      {!isWorkspace && <Footer />}
    </div>
  );
}
