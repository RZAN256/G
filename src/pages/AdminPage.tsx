import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2, Clock, ExternalLink, FileUp, Loader2, Lock, LogOut, RefreshCw, Send, X,
} from 'lucide-react';
import { supabase, type AdminRequest } from '@/lib/supabase';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      return;
    }
    onLogin();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1220] px-4 text-slate-100" dir="rtl">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.12),transparent_55%)]" />
      <form onSubmit={submit} className="relative w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-black/30">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400">
            <Lock className="h-5 w-5 text-slate-900" />
          </div>
          <h1 className="text-lg font-bold">لوحة تحكم الآدمن</h1>
          <p className="mt-1 text-xs text-slate-400">ميدا التعليمية</p>
        </div>

        <div className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="البريد الإلكتروني"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
            dir="ltr"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
            dir="ltr"
          />
          {error && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-sm text-rose-300">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-emerald-500 px-4 py-3 text-sm font-bold text-slate-900 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تسجيل الدخول
          </button>
        </div>

        <a href="#/" className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400 transition hover:text-sky-300">
          <ExternalLink className="h-3.5 w-3.5" />
          الرجوع لصفحة العميل
        </a>
      </form>
    </div>
  );
}

function RequestCard({ request, onSent }: { request: AdminRequest; onSent: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (f.type !== 'application/pdf') {
      setError('يجب اختيار ملف PDF فقط.');
      return;
    }
    setFile(f);
  };

  const send = async () => {
    if (!file) {
      setError('اختر ملف PDF أولاً.');
      return;
    }
    setUploading(true);
    setError(null);
    const pdfPath = `pdfs/${request.id}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('request-pdfs')
      .upload(pdfPath, file, { contentType: 'application/pdf', upsert: false });

    if (uploadError) {
      setUploading(false);
      setError('تعذّر رفع الملف، حاول مرة أخرى.');
      return;
    }

    const { error: updateError } = await supabase
      .from('summary_requests')
      .update({ status: 'ready', pdf_path: pdfPath, pdf_name: file.name })
      .eq('id', request.id);

    setUploading(false);
    if (updateError) {
      setError('تم رفع الملف لكن تعذّر تحديث حالة الطلب.');
      return;
    }
    onSent();
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-lg shadow-black/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold">{request.customer_name}</p>
          <p className="mt-0.5 text-xs text-sky-300">{request.book_name}</p>
          <p className="mt-1 text-[11px] text-slate-500">{formatDate(request.created_at)}</p>
        </div>
        {request.status === 'ready' ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            جاهز
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
            <Clock className="h-3 w-3" />
            منتظر
          </span>
        )}
      </div>

      <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
        <p className="mb-1 text-[11px] font-semibold text-slate-400">الملخص المطلوب</p>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{request.summary_details}</p>
        {request.notes && (
          <>
            <p className="mb-1 mt-3 text-[11px] font-semibold text-slate-400">ملاحظات</p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{request.notes}</p>
          </>
        )}
      </div>

      <img
        src={request.image_data}
        alt={`صورة الطلب لـ ${request.customer_name}`}
        className="mt-3 max-h-48 w-full rounded-xl border border-white/10 object-cover"
      />

      {request.status === 'pending' ? (
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-medium transition hover:bg-white/10"
          >
            <FileUp className="h-4 w-4 text-sky-300" />
            {file ? file.name : 'اختيار ملف PDF من الجهاز'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {error && <p className="text-xs text-rose-300">{error}</p>}
          <button
            type="button"
            onClick={send}
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-emerald-500 py-2.5 text-sm font-bold text-slate-900 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {uploading ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
          </button>
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-center text-xs text-emerald-300">
          تم رفع الملف: {request.pdf_name}
        </p>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState<boolean | null>(null);
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const query = supabase.from('summary_requests').select('*').order('created_at', { ascending: false });
    const { data, error } = filter === 'pending' ? await query.eq('status', 'pending') : await query;
    if (!error && data) setRequests(data as AdminRequest[]);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    loadRequests();
    const channel = supabase
      .channel('admin-requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'summary_requests' }, loadRequests)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, loadRequests]);

  if (session === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1220]" dir="rtl">
        <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onLogin={() => setSession(true)} />;
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#0b1220] text-slate-100" dir="rtl">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.1),transparent_55%)]" />

      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1220]/80 backdrop-blur">
        <div className="mx-auto flex max-w-[520px] items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-base font-bold leading-tight">لوحة الآدمن</h1>
            <p className="text-[11px] text-slate-400 leading-tight">ميدا التعليمية</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadRequests}
              className="rounded-full border border-white/10 bg-white/5 p-2 transition hover:bg-white/10 active:scale-95"
              aria-label="تحديث"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-400/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400/20 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-[520px] px-4 pb-16 pt-5">
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => setFilter('pending')}
            className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition ${
              filter === 'pending'
                ? 'border-sky-400/40 bg-sky-400/15 text-sky-300'
                : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            الطلبات المنتظرة
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition ${
              filter === 'all'
                ? 'border-sky-400/40 bg-sky-400/15 text-sky-300'
                : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            كل الطلبات
          </button>
        </div>

        {loading && requests.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-14 text-center">
            <X className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm text-slate-400">
              {filter === 'pending' ? 'ما في طلبات منتظرة' : 'ما في طلبات بعد'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filter === 'pending' && pendingCount > 0 && (
              <p className="text-center text-xs text-slate-400">{pendingCount} طلب منتظر</p>
            )}
            {requests.map((r) => (
              <RequestCard key={r.id} request={r} onSent={loadRequests} />
            ))}
          </div>
        )}

        <a
          href="#/"
          className="mt-8 flex items-center justify-center gap-1.5 text-xs text-slate-400 transition hover:text-sky-300"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          الرجوع لصفحة العميل
        </a>
      </main>
    </div>
  );
}
