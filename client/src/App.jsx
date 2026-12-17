import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { isStaticMode } from './api/client.js';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import LessonsPage from './pages/LessonsPage.jsx';
import LessonDetailPage from './pages/LessonDetailPage.jsx';
import PracticeListPage from './pages/PracticeListPage.jsx';
import PracticeLabPage from './pages/PracticeLabPage.jsx';
import MaterialsPage from './pages/MaterialsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import TeacherDashboardPage from './pages/TeacherDashboardPage.jsx';

export default function App() {
  const staticMode = isStaticMode();
  const Router = staticMode ? HashRouter : BrowserRouter;

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/dang-nhap" element={<AuthPage />} />
              <Route path="/ly-thuyet" element={<LessonsPage />} />
              <Route path="/ly-thuyet/:slug" element={<LessonDetailPage />} />
              <Route path="/thuc-hanh" element={<PracticeListPage />} />
              <Route path="/thuc-hanh/:slug" element={<PracticeLabPage />} />
              <Route path="/tai-lieu" element={<MaterialsPage />} />
              <Route path="/ho-so" element={<ProfilePage />} />
              <Route path="/giao-vien" element={<TeacherDashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
            ScratchEdu VN — Nền tảng học &amp; tự động chấm bài lập trình Scratch 3.0 dành cho học sinh Tin học THCS (Lớp 6, 7, 8, 9).
            {staticMode && (
              <span className="ml-2 inline-block bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                Chế độ Web tĩnh (Lưu tiến độ trên trình duyệt)
              </span>
            )}
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}
