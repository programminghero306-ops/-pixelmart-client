"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { Suspense } from "react";

function safeCallbackUrl(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  return value;
}

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl") || searchParams.get("callbackURL"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      toast.error("Image upload is not configured (missing imgbb API key).");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setImage(data.data.url);
        toast.success("Profile photo uploaded successfully!");
      } else {
        toast.error(data?.error?.message || "Failed to upload image");
      }
    } catch {
      toast.error("Image upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password || !image.trim()) {
      toast.error("All fields are required, including a profile photo.");
      return;
    }

    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      toast.error("Password must be at least 6 characters and contain at least one uppercase and one lowercase letter.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: image.trim(),
      });

      if (error) {
        toast.error(error.message || "Registration failed.");
        return;
      }

      toast.success("Registration successful! Please log in.");
      router.push(callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login");
    } catch (err: any) {
      toast.error(err?.message || "An error occurred during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-100px] top-[180px] h-[360px] w-[360px] rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>
      <Navbar />
      <div className="relative mx-auto flex min-h-[calc(100vh-73px)] max-w-7xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-card-strong w-full max-w-md rounded-3xl p-8 shadow-2xl shadow-black/30">
          <div className="text-center">
            <span className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Join PixelMart
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white">Create your account</h1>
            <p className="mt-2 text-sm text-slate-400">Join as a buyer and start exploring digital products.</p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleRegister}>
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-300">Full Name</label>
              <input id="name" name="name" type="text" required value={name} onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                placeholder="John Doe" />
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-300">Email Address</label>
              <input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                placeholder="you@example.com" />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">Password</label>
              <div className="relative">
                <input id="password" name="password" type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 pr-11 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="Enter a strong password" />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-white" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">At least 6 characters, with one uppercase and one lowercase letter.</p>
            </div>

            <div>
              <label htmlFor="photoUrl" className="mb-1.5 block text-sm font-medium text-slate-300">Profile Photo (URL or upload)</label>
              <input id="photoUrl" name="photoUrl" type="url" value={image} onChange={(e) => setImage(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                placeholder="https://example.com/photo.jpg" />
              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-medium text-slate-500">Or upload an image file (imgbb):</label>
                <input type="file" accept="image/*" onChange={handleImageUpload}
                  className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-xl file:border-0 file:bg-violet-500/15 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-violet-200 hover:file:bg-violet-500/25" />
                {uploading && <p className="mt-2 text-xs text-violet-300">Uploading photo...</p>}
              </div>
              {image && (
                <div className="mt-3">
                  <img src={image} alt="Profile preview" className="h-16 w-16 rounded-full border border-white/10 object-cover" />
                </div>
              )}
            </div>

            <button type="submit" disabled={loading || uploading} className="gradient-cta w-full rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {loading ? "Creating account..." : "Register"}
            </button>

            <p className="text-center text-sm text-slate-400">
              Already have an account?{" "}
              <Link href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"} className="font-medium text-violet-300 hover:text-violet-200">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050510] flex items-center justify-center text-slate-400">Loading...</div>}>
      <RegisterPageContent />
    </Suspense>
  );
}
