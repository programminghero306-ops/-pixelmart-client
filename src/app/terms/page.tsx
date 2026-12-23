import { Navbar } from "@/components/Navbar";

const SECTIONS = [
  { title: "Using PixelMart", body: "By using PixelMart, you agree to use the platform lawfully and respectfully. You are responsible for keeping your account credentials secure and for activity under your account." },
  { title: "Accounts and roles", body: "Users may register as buyers and may apply to become sellers. Seller applications are reviewed by admins. PixelMart may suspend or block accounts that violate these terms or harm the community." },
  { title: "Digital products", body: "Sellers are responsible for the accuracy, ownership, and quality of the products they upload. Products must not infringe intellectual property rights or contain malicious content. PixelMart may review, approve, reject, or remove listings." },
  { title: "Purchases and downloads", body: "When you purchase a digital product, you receive a license to use it according to the product listing. Payments are processed through Stripe. After successful payment verification, eligible downloads become available in your account." },
  { title: "Refunds", body: "Because digital products are delivered instantly, refunds are handled case-by-case for issues such as duplicate charges, non-delivery, or materially defective files. Contact support with your order details." },
  { title: "Reviews", body: "Reviews must be honest and based on real purchases. Sellers may not review their own products. PixelMart may remove abusive or fraudulent reviews." },
  { title: "Changes", body: "We may update these terms as PixelMart evolves. Continued use of the platform after updates means you accept the revised terms." },
];

export default function TermsPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-4xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Legal</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Terms of <span className="text-gradient">Service</span></h1>
        <p className="mt-4 text-slate-400">Last updated: March 2026. Please read these terms before using PixelMart.</p>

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
