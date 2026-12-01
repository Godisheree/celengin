"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Sparkles, Loader2, Copy, Check, AlertCircle, RefreshCw, Send, MessageSquare, ShieldAlert, X, ChevronDown } from "lucide-react";

interface AiAnalyzerProps {
  selectedMonth?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function AiAnalyzer({ selectedMonth }: AiAnalyzerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Ambil bulan aktif saat ini (YYYY-MM)
  const activeMonth = selectedMonth || getCurrentMonth();
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  // State untuk chat interaktif & visual bubble
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Chips saran pertanyaan finansial
  const suggestedPrompts = [
    "Apakah keuangan saya akan safe kedepannya menurut perhitungan kamu?",
    "Bagaimana cara menekan pengeluaran belanja saya yang sangat besar?",
    "Berapa porsi ideal untuk investasi dari sisa saldo bersih saya?",
  ];

  // Auto-scroll ke bagian bawah chat saat ada pesan baru atau dibuka
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [chatMessages, chatLoading, isOpen]);

  // Load hasil analisis sebelumnya dari localStorage jika ada
  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setError("");
    const cachedData = localStorage.getItem(`ai_analysis_${activeMonth}`);
    if (cachedData) {
      setResult(cachedData);
    } else {
      setResult("");
    }
    // Reset chat saat pindah bulan
    setChatMessages([]);
    setIsOpen(false);
  }, [activeMonth]);

  // Efek teks loading bergantian agar interaktif
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % 4);
      }, 3000);
    } else {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const loadingTexts = [
    "Membaca data transaksi dari database...",
    "Menganalisis anggaran pengeluaran...",
    "Merumuskan tips penghematan finansial...",
    "Gemini sedang menulis analisis untukmu...",
  ];

  async function handleAnalyze() {
    setLoading(true);
    setError("");
    setResult("");
    setChatMessages([]);
    setIsOpen(false);

    try {
      const response = await fetch("/api/analisis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ month: activeMonth }),
      });

      if (!response.ok) {
        let errMsg = "Gagal memproses data.";
        try {
          const errData = await response.json();
          errMsg = errData.error || errMsg;
        } catch {}
        throw new Error(errMsg);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) {
        throw new Error("Gagal membaca respon stream dari server.");
      }

      let done = false;
      let accumulatedText = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          accumulatedText += chunk;
          setResult(accumulatedText);
        }
      }

      // Simpan ke localStorage setelah sukses
      if (accumulatedText) {
        localStorage.setItem(`ai_analysis_${activeMonth}`, accumulatedText);
      }
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        setError(err.message || "Koneksi terputus. Silakan coba lagi.");
      } else {
        setError("Koneksi terputus. Silakan coba lagi.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Fungsi kirim pesan obrolan ke AI
  async function handleSendMessage(textToSend?: string) {
    const messageContent = textToSend || inputMessage;
    if (!messageContent.trim() || chatLoading) return;

    const newMessages: Message[] = [
      ...chatMessages,
      { role: "user", content: messageContent },
    ];

    setChatMessages(newMessages);
    if (!textToSend) setInputMessage("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          month: activeMonth,
          messages: newMessages,
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal mengirim pesan.");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) {
        throw new Error("Gagal membaca respon obrolan dari server.");
      }

      // Tambahkan slot pesan kosong untuk assistant yang akan di-stream
      setChatMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      let done = false;
      let accumulatedText = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          // eslint-disable-next-line
          accumulatedText += chunk;
          
          setChatMessages((prev) => {
            const updated = [...prev];
            if (updated.length > 0) {
              updated[updated.length - 1] = {
                role: "assistant",
                content: accumulatedText,
              };
            }
            return updated;
          });
        }
      }
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ Maaf, terjadi kesalahan saat menghubungi asisten keuangan Anda. Silakan coba sesaat lagi." },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function handleCopy() {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Parser Markdown Ringan (Tanpa Library)
  function renderMarkdown(text: string) {
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Judul #### (h4)
      if (line.startsWith("#### ")) {
        return (
          <h4 key={idx} className="text-[13px] font-bold mt-3 mb-1 text-fg flex items-center gap-1.5">
            {parseBold(line.slice(5))}
          </h4>
        );
      }
      // Judul ### (h3)
      if (line.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-sm font-bold mt-4 mb-1.5 text-fg flex items-center gap-1.5">
            {parseBold(line.slice(4))}
          </h3>
        );
      }
      // Judul ## (h2)
      if (line.startsWith("## ")) {
        return (
          <h2 key={idx} className="text-base font-bold mt-5 mb-2 text-fg border-b border-line pb-1 flex items-center gap-2">
            {parseBold(line.slice(3))}
          </h2>
        );
      }
      // Judul # (h1)
      if (line.startsWith("# ")) {
        return (
          <h1 key={idx} className="text-lg font-bold mt-6 mb-3 text-fg">
            {parseBold(line.slice(2))}
          </h1>
        );
      }
      // Numbered list (1. 2. 3. dst)
      const numberedMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
      if (numberedMatch) {
        return (
          <li key={idx} className="ml-4 list-decimal my-1 text-[13px] leading-relaxed text-fg-soft">
            {parseBold(numberedMatch[2])}
          </li>
        );
      }
      // Bullet point
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        const cleanLine = line.trim().startsWith("- ") ? line.trim().slice(2) : line.trim().slice(2);
        return (
          <li key={idx} className="ml-4 list-disc my-1 text-[13px] leading-relaxed text-fg-soft">
            {parseBold(cleanLine)}
          </li>
        );
      }
      // Horizontal rule
      if (line.trim() === "---" || line.trim() === "***") {
        return <hr key={idx} className="my-3 border-line" />;
      }
      // Baris kosong
      if (line.trim() === "") {
        return <div key={idx} className="h-2" />;
      }
      // Paragraf biasa
      return (
        <p key={idx} className="text-[13px] my-1 leading-relaxed text-fg-soft">
          {parseBold(line)}
        </p>
      );
    });
  }

  function parseBold(text: string) {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return (
          <strong key={i} className="font-semibold text-fg">
            {part}
          </strong>
        );
      }
      return part;
    });
  }

  return (
    <div className="space-y-6">
      {/* Kartu Analisis Utama */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-card overflow-hidden transition-all duration-300">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Sparkles className="h-4.5 w-4.5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-fg">Analisis Keuangan AI</h3>
              <p className="text-[11px] text-fg-muted">Dapatkan insight finansial otomatis dari Gemini</p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {result && !loading && (
              <>
                <button
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:bg-surface-2 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Analisis Ulang</span>
                </button>
                <button
                  onClick={handleCopy}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-fg-soft transition-colors hover:bg-surface-2"
                  title="Salin hasil"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="relative min-h-[100px] rounded-xl bg-surface-2 border border-line-soft p-4 transition-all duration-200">
          {/* State 1: Belum ada hasil & sedang tidak loading */}
          {!result && !loading && !error && (
            <div className="flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-fg-soft mb-3.5 max-w-sm">
                Ingin tahu pola pengeluaranmu bulan ini? AI bisa bantu merangkum, mengevaluasi budget, dan memberikan saran penghematan.
              </p>
              <button
                onClick={handleAnalyze}
                className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-fab transition-all hover:bg-brand-strong active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Analisis Keuangan Bulan Ini</span>
              </button>
            </div>
          )}

          {/* State 2: Sedang Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <Loader2 className="h-7 w-7 animate-spin text-brand mb-3" />
              <p className="text-xs font-medium text-fg">{loadingTexts[loadingStep]}</p>
              <p className="text-[10px] text-fg-muted mt-1">Ini memerlukan waktu beberapa detik...</p>
              
              {/* Real-time streaming preview */}
              {result && (
                <div className="w-full text-left mt-6 pt-4 border-t border-line text-xs max-h-[150px] overflow-y-auto text-fg-soft opacity-60">
                  {renderMarkdown(result)}
                </div>
              )}
            </div>
          )}

          {/* State 3: Terdapat Error */}
          {error && (
            <div className="flex flex-col items-center justify-center text-center py-6 text-expense">
              <AlertCircle className="h-6 w-6 mb-2" />
              <p className="text-xs font-medium">{error}</p>
              <p className="text-[10px] text-fg-muted mt-1 mb-3.5">Pastikan GEMINI_API_KEY sudah diset dengan benar.</p>
              <button
                onClick={handleAnalyze}
                className="rounded-lg border border-expense bg-expense-soft px-3 py-1.5 text-xs font-semibold text-expense hover:bg-expense/10"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* State 4: Ada Hasil & Selesai loading / sedang streaming */}
          {result && !loading && (
            <div className="prose prose-sm max-w-none text-fg-soft">
              <div className="space-y-1">{renderMarkdown(result)}</div>
            </div>
          )}
        </div>
      </div>

      {/* ===== Bubble Chat Widget Melayang ===== */}
      {mounted && typeof document !== "undefined" && result && !loading && createPortal(
        <>
          {/* Dialog Box Chat — posisi fixed terpisah dari tombol */}
          {isOpen && (
            <div
              className="fixed right-4 sm:right-6 z-[99] flex flex-col rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden w-[calc(100vw-2rem)] sm:w-[380px] bottom-40 lg:bottom-24"
              style={{
                height: "min(420px, calc(100vh - 12rem))",
                boxShadow: "0 12px 40px rgba(0, 0, 0, 0.25)",
              }}
            >
              {/* Header Box Chat */}
              <div className="shrink-0 flex items-center justify-between border-b border-line bg-surface-2 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-fg">Diskusi Finansial</h3>
                    <p className="text-[10px] text-fg-muted">Asisten Keuangan AI Anda</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg p-1 text-fg-muted hover:bg-line-soft transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Warning Filter Topik Keuangan */}
              <div className="shrink-0 flex items-start gap-1.5 bg-amber-500/5 border-b border-amber-500/10 px-3.5 py-1.5 text-[9.5px] leading-tight text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-3 w-3 shrink-0 mt-0.5" />
                <span>Topik terfilter. AI hanya menjawab seputar keuangan & anggaran Anda.</span>
              </div>

              {/* Area Daftar Percakapan */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 bg-surface/50">
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                    <div className="h-10 w-10 rounded-full bg-brand/5 text-brand flex items-center justify-center mb-2 animate-bounce">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-fg mb-1">Butuh Bantuan Analisis?</p>
                    <p className="text-[10.5px] text-fg-muted max-w-[200px]">
                      Silakan pilih rekomendasi pertanyaan atau ketik langsung di bawah.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.role === "user"
                            ? "bg-brand text-white rounded-tr-none"
                            : "bg-surface-2 text-fg-soft border border-line-soft rounded-tl-none space-y-1"
                        }`}
                      >
                        {msg.role === "user" ? (
                          msg.content
                        ) : (
                          <div className="prose prose-sm max-w-none">
                            {renderMarkdown(msg.content)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
                {chatLoading && chatMessages[chatMessages.length - 1]?.role === "user" && (
                  <div className="flex items-center gap-1.5 text-xs text-fg-muted pl-2 animate-pulse">
                    <Loader2 className="h-3 w-3 animate-spin text-indigo-500" />
                    <span>Gemini sedang menulis...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chips Rekomendasi Pertanyaan — scrollbar invisible */}
              <div className="shrink-0 px-4 py-2 border-t border-line-soft bg-surface-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-fg-muted mb-1.5">Rekomendasi Pertanyaan:</p>
                <div
                  className="flex gap-1.5 overflow-x-auto pb-1"
                  style={{
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    WebkitOverflowScrolling: "touch",
                  }}
                >
                  {suggestedPrompts.map((promptText, index) => (
                    <button
                      key={index}
                      onClick={() => handleSendMessage(promptText)}
                      disabled={chatLoading}
                      className="shrink-0 whitespace-nowrap text-[10.5px] bg-surface border border-line hover:border-brand/30 hover:bg-brand/5 transition-all text-fg-soft px-2.5 py-1 rounded-lg disabled:opacity-50"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Send Message */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="shrink-0 flex items-center gap-2 border-t border-line p-3 bg-surface"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Tanyakan analisis keuangan..."
                  disabled={chatLoading}
                  className="flex-1 min-w-0 bg-surface-2 border border-line rounded-xl px-3 py-1.5 text-xs text-fg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-70"
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || chatLoading}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-strong disabled:opacity-40 transition-all active:scale-95"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* Tombol Pemicu Bubble Chat — fixed terpisah */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="fixed bottom-28 lg:bottom-8 right-5 sm:right-6 z-[99] flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-xl hover:scale-105 hover:bg-brand-strong active:scale-95 transition-all duration-300 group"
            style={{ boxShadow: "0 8px 24px rgba(99, 102, 241, 0.4)" }}
          >
            {isOpen ? (
              <ChevronDown className="h-5.5 w-5.5 transition-transform" />
            ) : (
              <>
                <MessageSquare className="h-5 w-5 transition-transform" />
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-indigo-500 text-[8px] font-bold text-white ring-2 ring-white">
                  AI
                </span>
              </>
            )}
            {/* Tooltip Hover */}
            {!isOpen && (
              <span className="absolute right-14 whitespace-nowrap bg-fg text-surface text-[10px] font-semibold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                Tanya Keuangan AI
              </span>
            )}
          </button>
        </>,
        document.body
      )}
    </div>
  );
}

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
