import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Blocks,
  FolderOpen,
  GraduationCap,
  KeyRound,
  LogOut,
  Sparkles,
  User,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ChangePasswordModal from './ChangePasswordModal.jsx';

export default function Navbar() {
  const { user, logout, backendInfo } = useAuth();
  const navigate = useNavigate();
  const [pwModalOpen, setPwModalOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition ${
      isActive
        ? 'bg-white text-[#4C97FF] shadow-sm'
        : 'text-white/95 hover:bg-white/15'
    }`;

  return (
    <>
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#4C97FF] via-[#5B8DEF] to-[#7C66FF] shadow-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 text-white group">
          <div className="w-10 h-10 rounded-xl bg-[#FFBF00] text-slate-900 flex items-center justify-center font-display font-bold text-xl shadow-md group-hover:scale-105 transition">
            S
          </div>
          <div className="leading-tight">
            <div className="font-display font-bold text-lg tracking-wide flex items-center gap-1.5">
              ScratchEdu <span className="text-[#FFE066]">VN</span>
              {backendInfo?.liveDb ? (
                <span className="rounded-full bg-emerald-400/25 border border-emerald-200/40 px-2 py-0.5 text-[10px] font-bold text-emerald-50">
                  {backendInfo.mode === 'github-db'
                    ? 'GitHub Live DB'
                    : backendInfo.mode === 'cloudflare-d1'
                    ? 'Cloud Live DB'
                    : 'Live DB'}
                </span>
              ) : (
                <span className="rounded-full bg-amber-400/25 border border-amber-200/40 px-2 py-0.5 text-[10px] font-semibold text-amber-100">
                  Cần bật DB / Local
                </span>
              )}
            </div>
            <div className="text-[11px] text-white/85 font-medium hidden sm:block">
              Học & Chấm bài Scratch THCS (Lớp 6–9)
            </div>
          </div>
        </Link>

        {/* Main Navigation */}
        <nav className="flex items-center gap-1 overflow-x-auto">
          <NavLink to="/ly-thuyet" className={linkClass}>
            <BookOpen className="w-4 h-4" />
            <span>Lý thuyết A–Z</span>
          </NavLink>
          <NavLink to="/thuc-hanh" className={linkClass}>
            <Blocks className="w-4 h-4" />
            <span>Thực hành & Tự chấm</span>
          </NavLink>
          <NavLink to="/tai-lieu" className={linkClass}>
            <FolderOpen className="w-4 h-4" />
            <span className="hidden md:inline">Kho tài liệu 12 chương</span>
            <span className="md:hidden">Tài liệu</span>
          </NavLink>
          {user?.role === 'teacher' && (
            <NavLink to="/giao-vien" className={linkClass}>
              <LayoutDashboard className="w-4 h-4" />
              <span>Quản lý GV</span>
            </NavLink>
          )}
        </nav>

        {/* User Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <>
              {user.role === 'student' && (
                <div className="hidden sm:flex items-center gap-1 bg-amber-400 text-slate-900 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                  {user.xp} XP
                </div>
              )}
              <Link
                to={user.role === 'teacher' ? '/giao-vien' : '/ho-so'}
                className="flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-xl text-sm font-semibold transition"
              >
                {user.role === 'teacher' ? (
                  <GraduationCap className="w-4 h-4 text-amber-300" />
                ) : (
                  <User className="w-4 h-4 text-amber-200" />
                )}
                <span className="max-w-[120px] truncate">{user.full_name}</span>
                {user.role === 'student' && (
                  <span className="text-[11px] bg-white/20 px-1.5 py-0.5 rounded-md hidden lg:inline">
                    Lớp {user.grade}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => setPwModalOpen(true)}
                title="Đổi mật khẩu"
                className="p-2 rounded-xl bg-white/15 hover:bg-white/30 text-white transition"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Đăng xuất"
                className="p-2 rounded-xl bg-white/15 hover:bg-rose-500 text-white transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              to="/dang-nhap"
              className="bg-[#FFBF00] hover:bg-amber-400 text-slate-900 font-bold text-sm px-4 py-2 rounded-xl shadow-sm transition"
            >
              Đăng nhập / Đăng ký
            </Link>
          )}
        </div>
      </div>
    </header>
    <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </>
  );
}
