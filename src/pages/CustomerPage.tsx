import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Clock, Download, FileText, ImagePlus, Loader2, X } from 'lucide-react';
import { getDeviceId, supabase, type DeviceRequest } from '@/lib/supabase';

const MAX_IMAGE_DIMENSION = 1000;
const MAX_IMAGE_BYTES = 700 * 1024;

async function resizeImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > MAX_IMAGE_BYTES && quality > 0.3) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

export default function CustomerPage() {
  const [deviceId, setDeviceId] = useState<string>('');
  const [requests, setRequests] = useState<DeviceRequest[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);
  const [unreadReady, setUnreadReady] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [bookName, setBookName] = useState('');
  const [summaryDetails, setSummaryDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevStatuses = useRef<Map<string, string>>(new Map());

  const loadRequests = useCallback(async (id: string) => {
    const { data, error } = await supabase.rpc('get_device_requests', { p_device_id: id });
    if (!error && data) {
      setRequests(data as DeviceRequest[]);
    }
  }, []);

  useEffect(() => {
    const id = getDeviceId();
    setDeviceId(id);
    loadRequests(id);

    const channel = supabase
      .channel('device-requests')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'summary_requests' },
        () => loadRequests(id)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadRequests]);

  useEffect(() => {
    const readyIds = new Set(requests.filter((r) => r.status === 'ready').map((r) => r.id));
    let newlyReady = 0;
    for (const id of readyIds) {
      if (!prevStatuses.current.has(id)) continue;
      if (prevStatuses.current.get(id) !== 'ready') newlyReady += 1;
    }
    for (const r of requests) prevStatuses.current.set(r.id, r.status);

    if (newlyReady > 0) {
      setUnreadReady((n) => n + newlyReady);
      setToast('وصل طلبك!');
      setTimeout(() => setToast(null), 5000);
    }
  }, [requests]);

  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    try {
      const dataUrl = await resizeImage(file);
      setImageData(dataUrl);
      setImageName(file.name);
    } catch {
      setFormError('تعذّر قراءة الصورة، جرّب صورة أخرى.');
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!customerName.trim() || !bookName.trim() || !summaryDetails.trim() || !imageData) {
      setFormError('يرجى تعبئة الحقول الإجبارية وإرفاق الصورة.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('summary_requests').insert({
      device_id: getDeviceId(),
      customer_name: customerName.trim(),
      book_name: bookName.trim(),
      summary_details: summaryDetails.trim(),
      notes: notes.trim() || null,
      image_data: imageData,
    });
    setSubmitting(false);

    if (error) {
      setFormError('حدث خطأ أثناء الإرسال، حاول مرة أخرى.');
      return;
    }
    setSuccess(true);
    setCustomerName('');
    setBookName('');
    setSummaryDetails('');
    setNotes('');
    setImageData(null);
    setImageName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => setSuccess(false), 6000);
    loadRequests(getDeviceId());
  };

  const downloadPdf = async (requestId: string) => {
    const { data: path, error } = await supabase.rpc('get_device_pdf_url', {
      p_device_id: getDeviceId(),
      p_request_id: requestId,
    });
    if (error || !path) return;
    window.open(
      `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${path}`,
      '_blank'
    );
  };

  const openQueue = () => {
    setQueueOpen(true);
    setUnreadReady(0);
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-slate-100" dir="rtl">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(16,185,129,0.08),transparent_50%)]" />

      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1220]/80 backdrop-blur">
        <div className="mx-auto flex max-w-[520px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 font-bold text-slate-900">م</div>
            <div>
              <h1 className="text-base font-bold leading-tight">ميدا التعليمية</h1>
              <p className="text-[11px] text-slate-400 leading-tight">خدمة تلخيص الكتب والمواد</p>
            </div>
          </div>
          <button
            onClick={openQueue}
            className="relative flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition hover:bg-white/10 active:scale-95"
          >
            <Bell className="h-4 w-4 text-sky-300" />
            قائمة الانتظار
            {unreadReady > 0 && (
              <span className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[11px] font-bold text-slate-900">
                {unreadReady}
              </span>
            )}
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed top-16 right-1/2 z-40 translate-x-1/2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-5 py-2 text-sm font-semibold text-emerald-300 shadow-lg backdrop-blur">
          وصل طلبك
        </div>
      )}

      <main className="relative mx-auto max-w-[520px] px-4 pb-16 pt-6">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl shadow-black/20">
          <h2 className="mb-1 text-lg font-bold">اطلب تلخيصك الآن</h2>
          <p className="mb-5 text-sm text-slate-400">عبّئ النموذج وسنبلغك عندما يصبح ملخصك جاهزاً.</p>

          {success && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              تم إرسال طلبك بنجاح، تابع حالته من قائمة الانتظار.
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">الاسم <span className="text-rose-400">*</span></label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
                placeholder="اكتب اسمك الكامل"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                اسم الكتاب أو ما الذي تريد تلخيصه <span className="text-rose-400">*</span>
              </label>
              <input
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
                placeholder="مثال: كتاب مذكرات طبيب"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">الملخص المطلوب <span className="text-rose-400">*</span></label>
              <textarea
                value={summaryDetails}
                onChange={(e) => setSummaryDetails(e.target.value)}
                rows={5}
                className="w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
                placeholder="اشرح بالتفصيل ما تريده: عدد الصفحات، الأسلوب، الفصول المهمة..."
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">الصورة <span className="text-rose-400">*</span></label>
              {imageData ? (
                <div className="relative overflow-hidden rounded-xl border border-white/10">
                  <img src={imageData} alt="معاينة الصورة" className="h-36 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setImageData(null); setImageName(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                    className="absolute top-2 left-2 rounded-full bg-slate-900/80 p-1.5 transition hover:bg-rose-500/80"
                    aria-label="إزالة الصورة"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <p className="bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300">{imageName}</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-6 text-sm text-slate-400 transition hover:border-sky-400/50 hover:text-sky-300"
                >
                  <ImagePlus className="h-6 w-6" />
                  اضغط لاختيار صورة (إجبارية)
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickImage(e.target.files?.[0])}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">ملاحظات <span className="text-xs text-slate-500">(اختيارية)</span></label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-500 focus:border-sky-400/60 focus:bg-white/10"
                placeholder="أي تفاصيل إضافية تحب إضافتها"
              />
            </div>

            {formError && (
              <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-sm text-rose-300">{formError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-emerald-500 px-4 py-3 text-sm font-bold text-slate-900 shadow-lg shadow-sky-500/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
            </button>
          </form>
        </section>

        <footer className="mt-10 space-y-2 text-center">
          <p className="text-xs text-slate-500">© جميع الحقوق محفوظة لميدا التعليمية</p>
          <a href="#/admin" className="inline-block text-[11px] text-slate-600 transition hover:text-slate-400">
            دخول الآدمن
          </a>
        </footer>
      </main>

      {queueOpen && (
        <div className="fixed inset-0 z-30 flex flex-col bg-black/60 backdrop-blur-sm" onClick={() => setQueueOpen(false)}>
          <div
            className="mt-auto flex max-h-[85vh] flex-col rounded-t-3xl border-t border-white/10 bg-[#0f172a] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-bold">قائمة الانتظار</h2>
              <button onClick={() => setQueueOpen(false)} className="rounded-full p-1.5 transition hover:bg-white/10" aria-label="إغلاق">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {requests.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">ما عندك طلبات بعد.</p>
              ) : (
                requests.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{r.customer_name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          {r.book_name}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">{formatDate(r.created_at)}</p>
                      </div>
                      {r.status === 'ready' ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          جاهز
                        </span>
                      ) : (
                        <span className="flex shrink-0 items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                          <Clock className="h-3 w-3" />
                          في قائمة الانتظار
                        </span>
                      )}
                    </div>
                    {r.status === 'ready' && (
                      <button
                        onClick={() => downloadPdf(r.id)}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20 active:scale-[0.98]"
                      >
                        <Download className="h-4 w-4" />
                        تحميل الملف
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
