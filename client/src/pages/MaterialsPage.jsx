import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  FolderOpen,
  ExternalLink,
  Eye,
  Download,
  Upload,
  X,
  BookMarked
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const DRIVE_ROOT_URL = 'https://drive.google.com/drive/folders/1wPvW5nkPFjqobrxyOBs-pcpSUm7B72of';

export default function MaterialsPage() {
  const { user } = useAuth();
  const [folders, setFolders] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState('08-TAI-LIEU-PDF-12-CHUONG');
  const [previewItem, setPreviewItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest('/api/materials')
      .then((d) => {
        setFolders(d.folders || []);
        setMaterials(d.materials || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    selectedFolder === 'all'
      ? materials
      : materials.filter((m) => m.folder_key === selectedFolder);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0FBD8C] to-[#4C97FF] text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/20 px-3 py-1 rounded-full">
            <BookMarked className="w-3.5 h-3.5" /> Đồng bộ cấu trúc Google Drive Scratch THCS
          </div>
          <h1 className="font-display text-3xl font-bold">
            Kho Tài liệu PDF 12 Chương &amp; Học liệu Scratch
          </h1>
          <p className="text-white/90 text-sm max-w-2xl">
            Tra cứu nhanh 12 chương giáo trình Scratch, bài giảng HTML và dự án mẫu .sb3. Thầy/cô có thể chép file trực tiếp vào thư mục <code className="bg-black/20 px-1.5 py-0.5 rounded">materials/</code> trên PC hoặc tải lên trong Trang Giáo viên.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href={DRIVE_ROOT_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 bg-white text-slate-900 hover:bg-slate-100 font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <ExternalLink className="w-4 h-4 text-[#4C97FF]" /> Mở Google Drive gốc
          </a>
          {user?.role === 'teacher' && (
            <Link
              to="/giao-vien?tab=materials"
              className="inline-flex items-center gap-1.5 bg-[#FFBF00] hover:bg-amber-400 text-slate-900 font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm transition"
            >
              <Upload className="w-4 h-4" /> Nạp thêm tài liệu
            </Link>
          )}
        </div>
      </div>

      {/* Folder Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedFolder('all')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            selectedFolder === 'all'
              ? 'bg-[#4C97FF] text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:border-[#4C97FF]'
          }`}
        >
          Tất cả thư mục
        </button>
        {folders.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setSelectedFolder(f.key)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition inline-flex items-center gap-1.5 ${
              selectedFolder === f.key
                ? 'bg-[#0FBD8C] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-[#0FBD8C]'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            {f.label}
          </button>
        ))}
      </div>

      {/* Content List */}
      {loading ? (
        <div className="text-center py-16 text-slate-500">Đang quét kho tài liệu...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
          <p className="font-bold text-slate-700">Thư mục này chưa có file đính kèm.</p>
          <p className="text-sm text-slate-500">
            Hãy chép file PDF / HTML / SB3 vào thư mục <code>materials/{selectedFolder}</code> rồi tải lại trang!
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const hasLocalFile = Boolean(item.file_path);
            const canPreview = hasLocalFile && ['pdf', 'html', 'png', 'jpg', 'jpeg', 'txt'].includes(item.file_type);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-[#4C97FF] p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                      <FileText className="w-3.5 h-3.5" />
                      {item.chapter_number ? `Chương ${item.chapter_number}` : item.file_type.toUpperCase()}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">Lớp {item.grade}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{item.title}</h3>
                  {item.summary && (
                    <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 bg-[#4C97FF] hover:bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> Đọc trực tiếp
                    </button>
                  )}
                  {hasLocalFile && (
                    <a
                      href={item.file_path}
                      download
                      className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg transition"
                    >
                      <Download className="w-3.5 h-3.5" /> Tải về
                    </a>
                  )}
                  {!hasLocalFile && item.external_url && (
                    <a
                      href={item.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-lg transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Mở trên Drive
                    </a>
                  )}
                  {!hasLocalFile && (
                    <span className="text-[11px] text-slate-400 italic ml-auto">
                      Sẵn sàng nạp file cục bộ
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Embedded Reader Modal (PDF / HTML) */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="font-display font-bold text-slate-900 truncate pr-4">
                {previewItem.title}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewItem.file_path}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#4C97FF] hover:underline px-2"
                >
                  Mở tab mới ↗
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-xl bg-slate-200 hover:bg-rose-500 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewItem.file_path}
              title={previewItem.title}
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
