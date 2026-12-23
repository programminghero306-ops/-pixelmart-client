import { Navbar } from "@/components/Navbar";

const SECTIONS = [
  { title: "Information we collect", body: "We collect information you provide when you create an account (name, email, profile photo, phone, bio), apply as a seller (store name and description), make purchases, or contact support. We also collect technical data such as device/browser information and usage logs needed to operate and secure the service." },
  { title: "How we use information", body: "We use your information to provide and improve PixelMart, process orders and downloads, verify seller applications, prevent fraud, communicate important updates, and respond to support requests." },
  { title: "Payments", body: "Payments are processed securely by Stripe. PixelMart does not store your full card details. Payment verification and transaction records are stored to confirm purchases and enable downloads." },
  { title: "Sharing", body: "We do not sell your personal data. We share limited information with service providers (such as payment processing, hosting, and authentication) only as needed to run the platform." },
  { title: "Data security", body: "We use reasonable technical and organizational measures to protect your data. No method of transmission or storage is 100% secure, but we continuously work to keep PixelMart safe." },
  { title: "Your choices", body: "You can update your profile information from your account page. You may request account or data assistance by contacting support@pixelmart.dev." },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-4xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Legal</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Privacy <span className="text-gradient">Policy</span></h1>
        <p className="mt-4 text-slate-400">Last updated: March 2026. This policy explains how PixelMart collects and uses your information.</p>

        <div className="mt-10 space-y-5">
          {SECTIONS.map((s, i) => (
            <section key={s.title} className="glass-card rounded-3xl p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">0{i + 1}</p>
              <h2 className="mt-2 text-xl font-bold text-white">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-slate-400">{s.body}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
