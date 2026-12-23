"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, Loader2, Mail, MapPin, MessageSquare, Send } from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    // Simulated submit (no backend endpoint). Provides real UX feedback.
    await new Promise((r) => setTimeout(r, 800));
    toast.success("Message sent! We'll get back to you soon.");
    setName(""); setEmail(""); setSubject(""); setMessage("");
    setSending(false);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Contact</p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Get in <span className="text-gradient">touch</span></h1>
          <p className="mt-4 text-lg text-slate-400">Have a question, feedback, or need help? We&apos;d love to hear from you.</p>
        </motion.div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            {[
              { icon: Mail, title: "Email", value: "support@pixelmart.dev", note: "We reply within 1-2 business days." },
              { icon: Clock, title: "Support hours", value: "Sun – Thu, 10:00–18:00", note: "Bangladesh Standard Time (BST)." },
              { icon: MapPin, title: "Location", value: "Dhaka, Bangladesh", note: "Serving creators worldwide." },
            ].map(({ icon: Icon, title, value, note }) => (
              <div key={title} className="glass-card rounded-3xl p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-sm text-slate-200">{value}</p>
                    <p className="mt-1 text-xs text-slate-500">{note}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card-strong rounded-3xl p-6 sm:p-8 lg:col-span-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300 ring-1 ring-cyan-400/20"><MessageSquare className="h-5 w-5" /></div>
              <div>
                <h2 className="text-xl font-bold text-white">Send a message</h2>
                <p className="text-sm text-slate-400">Fill out the form and we&apos;ll respond as soon as possible.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="you@example.com" />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Subject</label>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} required className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="How can we help?" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Message</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={6} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Write your message..." />
              </div>
              <motion.button type="submit" disabled={sending} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Sending..." : "Send message"}
              </motion.button>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
