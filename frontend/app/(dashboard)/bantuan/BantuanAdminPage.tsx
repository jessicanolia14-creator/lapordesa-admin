"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/services/api";

type Faq = { id: number; pertanyaan: string; jawaban: string; urutan: number; aktif: number };
type Contacts = { whatsapp_url: string | null; telepon: string | null; email: string | null; jam_operasional: string | null };
const emptyContacts: Contacts = { whatsapp_url: "", telepon: "", email: "", jam_operasional: "" };

async function request<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  const response = await apiFetch(path, {
    method,
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) throw new Error(payload.message || "Permintaan gagal.");
  return payload.data as T;
}

export default function BantuanAdminPage() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [contacts, setContacts] = useState<Contacts>(emptyContacts);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [faqForm, setFaqForm] = useState({ pertanyaan: "", jawaban: "", urutan: 0, aktif: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [faqData, contactData] = await Promise.all([
        request<Faq[]>("/bantuan/faq"),
        request<Contacts>("/bantuan/kontak"),
      ]);
      setFaqs(faqData);
      setContacts({
        whatsapp_url: contactData.whatsapp_url ?? "",
        telepon: contactData.telepon ?? "",
        email: contactData.email ?? "",
        jam_operasional: contactData.jam_operasional ?? "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data bantuan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function resetFaq() {
    setEditingId(null);
    setFaqForm({ pertanyaan: "", jawaban: "", urutan: 0, aktif: true });
  }

  async function saveFaq(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      await request(`/bantuan/faq${editingId ? `/${editingId}` : ""}`, editingId ? "PUT" : "POST", faqForm);
      setNotice(editingId ? "FAQ berhasil diperbarui." : "FAQ berhasil ditambahkan.");
      resetFaq(); await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "FAQ gagal disimpan.");
    } finally { setSaving(false); }
  }

  async function deactivateFaq(id: number) {
    if (!window.confirm("Nonaktifkan FAQ ini? FAQ tidak akan tampil di aplikasi mobile.")) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await request(`/bantuan/faq/${id}`, "DELETE");
      setNotice("FAQ dinonaktifkan."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "FAQ gagal dinonaktifkan."); }
    finally { setSaving(false); }
  }

  async function saveContacts(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      await request<Contacts>("/bantuan/kontak", "PUT", {
        whatsapp_url: contacts.whatsapp_url || null,
        telepon: contacts.telepon || null,
        email: contacts.email || null,
        jam_operasional: contacts.jam_operasional || null,
      });
      setNotice("Kontak bantuan berhasil disimpan dan tersedia di aplikasi mobile."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Kontak gagal disimpan."); }
    finally { setSaving(false); }
  }

  const fieldClass = "mt-2 w-full rounded-xl border border-[#D9DEE5] bg-white px-4 py-3 text-sm outline-none focus:border-[#00A97B]";
  const cardClass = "rounded-2xl border border-[#E1E7ED] bg-white p-6 shadow-sm";

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-8 py-9 font-[var(--font-poppins)] text-[#14294A]">
      <header className="mb-7">
        <h1 className="text-2xl font-bold">Bantuan</h1>
        <p className="mt-1 text-sm text-[#64748B]">Kelola FAQ dan saluran kontak yang ditampilkan di aplikasi mobile.</p>
      </header>
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="text-sm text-[#64748B]">Memuat data bantuan...</p> : (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <section className={cardClass}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">FAQ</h2><p className="text-xs text-[#64748B]">Urutan lebih kecil akan tampil lebih dulu.</p></div>
              {editingId && <button type="button" onClick={resetFaq} className="text-sm font-semibold text-[#008D66]">Batal edit</button>}
            </div>
            <form onSubmit={saveFaq} className="grid gap-4">
              <label className="text-sm font-semibold">Pertanyaan<input required maxLength={255} className={fieldClass} value={faqForm.pertanyaan} onChange={(e) => setFaqForm({ ...faqForm, pertanyaan: e.target.value })} /></label>
              <label className="text-sm font-semibold">Jawaban<textarea required maxLength={5000} rows={4} className={fieldClass} value={faqForm.jawaban} onChange={(e) => setFaqForm({ ...faqForm, jawaban: e.target.value })} /></label>
              <div className="flex flex-wrap items-center gap-5">
                <label className="text-sm font-semibold">Urutan<input type="number" min={0} max={10000} className={`${fieldClass} w-28`} value={faqForm.urutan} onChange={(e) => setFaqForm({ ...faqForm, urutan: Number(e.target.value) })} /></label>
                <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={faqForm.aktif} onChange={(e) => setFaqForm({ ...faqForm, aktif: e.target.checked })} />Aktif di mobile</label>
                <button disabled={saving} className="mt-5 rounded-xl bg-[#009968] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah FAQ"}</button>
              </div>
            </form>
            <div className="mt-7 divide-y divide-[#E8EDF2]">
              {faqs.length === 0 && <p className="py-5 text-sm text-[#64748B]">Belum ada FAQ. Tambahkan FAQ di atas.</p>}
              {faqs.map((faq) => (
                <article key={faq.id} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="font-semibold">{faq.pertanyaan}</h3><span className={`rounded-full px-2 py-1 text-[11px] ${faq.aktif ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{faq.aktif ? "Aktif" : "Nonaktif"}</span></div><p className="mt-1 whitespace-pre-wrap text-sm text-[#64748B]">{faq.jawaban}</p><p className="mt-2 text-xs text-[#94A3B8]">Urutan {faq.urutan}</p></div>
                    <div className="flex gap-3 text-sm font-semibold"><button type="button" onClick={() => { setEditingId(faq.id); setFaqForm({ pertanyaan: faq.pertanyaan, jawaban: faq.jawaban, urutan: faq.urutan, aktif: Boolean(faq.aktif) }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="text-[#008D66]">Edit</button>{Boolean(faq.aktif) && <button type="button" disabled={saving} onClick={() => void deactivateFaq(faq.id)} className="text-red-600">Nonaktifkan</button>}</div>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <section className={cardClass}>
            <h2 className="text-lg font-bold">Kontak bantuan</h2>
            <p className="mb-5 text-xs text-[#64748B]">Kosongkan kolom jika saluran tidak ingin ditampilkan.</p>
            <form onSubmit={saveContacts} className="grid gap-4">
              <label className="text-sm font-semibold">URL WhatsApp<input type="url" placeholder="https://wa.me/628..." className={fieldClass} value={contacts.whatsapp_url ?? ""} onChange={(e) => setContacts({ ...contacts, whatsapp_url: e.target.value })} /></label>
              <label className="text-sm font-semibold">Nomor telepon<input type="tel" className={fieldClass} value={contacts.telepon ?? ""} onChange={(e) => setContacts({ ...contacts, telepon: e.target.value })} /></label>
              <label className="text-sm font-semibold">Email<input type="email" className={fieldClass} value={contacts.email ?? ""} onChange={(e) => setContacts({ ...contacts, email: e.target.value })} /></label>
              <label className="text-sm font-semibold">Jam operasional<input maxLength={200} placeholder="Senin–Jumat, 08.00–16.00" className={fieldClass} value={contacts.jam_operasional ?? ""} onChange={(e) => setContacts({ ...contacts, jam_operasional: e.target.value })} /></label>
              <button disabled={saving} className="mt-2 rounded-xl bg-[#009968] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan kontak"}</button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
