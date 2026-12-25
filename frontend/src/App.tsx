import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import CoursesPage from "./pages/CoursesPage";
import CourseDetailPage from "./pages/CourseDetailPage";
import LessonPage from "./pages/learn/LessonPage";
import ArticlesPage from "./pages/articles/ArticlesPage";
import ArticleDetailPage from "./pages/articles/ArticleDetailPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";
import ContactPage from "./pages/ContactPage";
import CertificatePage from "./pages/CertificatePage";
import FlashcardsPage from "./pages/study/FlashcardsPage";
import NotesPage from "./pages/study/NotesPage";
import PracticePage from "./pages/practice/PracticePage";
import InterviewPage from "./pages/interview/InterviewPage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import AIAssistantPage from "./pages/ai/AIAssistantPage";
import StudioLayout from "./pages/studio/StudioLayout";
import StudioOverview from "./pages/studio/StudioOverview";
import StudioCourses from "./pages/studio/StudioCourses";
import CourseEditor from "./pages/studio/CourseEditor";
import StudioAiCourse from "./pages/studio/StudioAiCourse";
import StudioSubmissions from "./pages/studio/StudioSubmissions";
import StudioArticles from "./pages/studio/StudioArticles";
import ArticleEditor from "./pages/studio/ArticleEditor";
import StudioUsers from "./pages/studio/StudioUsers";
import StudioKnowledge from "./pages/studio/StudioKnowledge";
import StudioOrders from "./pages/studio/StudioOrders";
import PaymentResultPage from "./pages/payment/PaymentResultPage";
import Layout from "./components/layout/Layout";
import NotFound from "./pages/NotFound";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ThemeProvider } from "@/components/theme-provider";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { LanguageProvider } from "@/lib/i18n";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Google sign-in is optional; without a client id the provider (and its script) is skipped.
function GoogleProvider({ children }: { children: ReactNode }) {
  return GOOGLE_CLIENT_ID ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{children}</GoogleOAuthProvider> : <>{children}</>;
}

function App() {
  return (
    <LanguageProvider>
      <GoogleProvider>
        <ThemeProvider attribute="class" defaultTheme="light">
          <TooltipProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="courses" element={<CoursesPage />} />
                  <Route path="courses/:id" element={<CourseDetailPage />} />
                  <Route path="articles" element={<ArticlesPage />} />
                  <Route path="articles/:slug" element={<ArticleDetailPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="certificates/:code" element={<CertificatePage />} />

                  <Route element={<ProtectedRoute />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="flashcards" element={<FlashcardsPage />} />
                    <Route path="notes" element={<NotesPage />} />
                    <Route path="practice" element={<PracticePage />} />
                    <Route path="interview/:id?" element={<InterviewPage />} />
                    <Route path="learn/:courseId/:lessonId?" element={<LessonPage />} />
                    <Route path="ai-assistant" element={<AIAssistantPage />} />
                    <Route path="payment/result" element={<PaymentResultPage />} />
                  </Route>

                  <Route element={<ProtectedRoute roles={["TEACHER", "ADMIN"]} />}>
                    <Route path="studio" element={<StudioLayout />}>
                      <Route index element={<StudioOverview />} />
                      <Route path="courses" element={<StudioCourses />} />
                      <Route path="courses/:id" element={<CourseEditor />} />
                      <Route path="ai-course" element={<StudioAiCourse />} />
                      <Route path="submissions" element={<StudioSubmissions />} />
                      <Route path="articles" element={<StudioArticles />} />
                      <Route path="articles/:id" element={<ArticleEditor />} />
                      <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
                        <Route path="users" element={<StudioUsers />} />
                        <Route path="orders" element={<StudioOrders />} />
                        <Route path="knowledge" element={<StudioKnowledge />} />
                      </Route>
                    </Route>
                  </Route>
                </Route>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
            <Toaster />
            <Sonner position="top-right" />
          </TooltipProvider>
        </ThemeProvider>
      </GoogleProvider>
    </LanguageProvider>
  );
}

export default App;
