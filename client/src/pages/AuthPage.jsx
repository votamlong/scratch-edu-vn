import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, User, LogIn, UserPlus, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState(7);
  const [className, setClassName] = useState('7A1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(username, password);
      navigate(user.role === 'teacher' ? '/giao-vien' : '/ly-thuyet');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register({
        username,
        password,
        full_name: fullName,
        grade: Number(grade),
        class_name: className
      });
      navigate('/ly-thuyet');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (u, p) => {
    setUsername(u);
    setPassword(p);
    setError('');
    setBusy(true);
    try {
      const user = await login(u, p);
      navigate(user.role === 'teacher' ? '/giao-vien' : '/ly-thuyet');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 grid md:grid-cols-12 gap-6 items-start">
      {/* Demo Accounts Info Box */}
      <div className="md:col-span-5 bg-gradient-to-br from-[#4C97FF] to-[#7C66FF] text-white rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#FFE066]" />
          <h2 className="font-display text-2xl font-bold">Tài khoản dùng thử nhanh</h2>
        </div>
        <p className="text-sm text-white/90">
          Bấm nút bên dưới để đăng nhập ngay vào tài khoản mẫu đã có sẵn dữ liệu tiến độ học &amp; điểm chấm tự động:
        </p>

        <div className="space-y-3">
          <div className="bg-white/15 backdrop-blur rounded-2xl p-4 border border-white/25 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <User className="w-5 h-5 text-[#FFE066]" />
              Học sinh mẫu (Lớp 7A1)
            </div>
            <div className="text-xs text-white/90 space-y-0.5">
              <div>Tên đăng nhập: <code className="bg-black/25 px-1.5 py-0.5 rounded font-bold">hocsinh</code></div>
              <div>Mật khẩu: <code className="bg-black/25 px-1.5 py-0.5 rounded font-bold">123456</code></div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('hocsinh', '123456')}
              className="w-full mt-1 bg-[#FFBF00] hover:bg-amber-400 text-slate-900 font-bold text-sm py-2 rounded-xl transition"
            >
              Đăng nhập Học sinh ngay
            </button>
          </div>

          <div className="bg-white/15 backdrop-blur rounded-2xl p-4 border border-white/25 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <GraduationCap className="w-5 h-5 text-emerald-300" />
              Giáo viên mẫu (Quản trị lớp học)
            </div>
            <div className="text-xs text-white/90 space-y-0.5">
              <div>Tên đăng nhập: <code className="bg-black/25 px-1.5 py-0.5 rounded font-bold">giaovien</code></div>
              <div>Mật khẩu: <code className="bg-black/25 px-1.5 py-0.5 rounded font-bold">123456</code></div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('giaovien', '123456')}
              className="w-full mt-1 bg-white hover:bg-slate-100 text-[#4C97FF] font-bold text-sm py-2 rounded-xl transition"
            >
              Đăng nhập Giáo viên ngay
            </button>
          </div>
        </div>
      </div>

      {/* Login / Register Card */}
      <div className="md:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-8">
        <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`flex-1 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition ${
              tab === 'login' ? 'bg-white text-[#4C97FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <LogIn className="w-4 h-4" /> Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            className={`flex-1 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition ${
              tab === 'register' ? 'bg-white text-[#4C97FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Đăng ký Học sinh
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Tên đăng nhập</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ví dụ: hocsinh hoặc giaovien"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF] focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF] focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#4C97FF] hover:bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md transition disabled:opacity-60"
            >
              {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Họ và tên học sinh</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Minh Anh"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={grade}
                  onChange={(e) => {
                    const g = Number(e.target.value);
                    setGrade(g);
                    setClassName(`${g}A1`);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#4C97FF]"
                >
                  <option value={6}>Lớp 6</option>
                  <option value={7}>Lớp 7</option>
                  <option value={8}>Lớp 8</option>
                  <option value={9}>Lớp 9</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Tên lớp</label>
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="7A1"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF]"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Tên đăng nhập (viết liền không dấu)</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="minhanh_7a1"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu (tối thiểu 6 ký tự)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#0FBD8C] hover:bg-emerald-600 text-white font-bold py-3 rounded-xl shadow-md transition disabled:opacity-60"
            >
              {busy ? 'Đang tạo tài khoản...' : 'Tạo tài khoản Học sinh'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
