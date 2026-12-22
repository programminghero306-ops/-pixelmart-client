"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Quote,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
  Zap,
} from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { SectionReveal } from "@/components/SectionReveal";
import { fetchHomeData, type FeaturedReview, type HomeData, type ProductView } from "@/lib/home-api";

const COLLAGE_TYPES = [
  { label: "Templates", icon: LayoutTemplate },
  { label: "UI Kits", icon: Layers },
  { label: "E-books", icon: FileText },
  { label: "Graphics", icon: ImageIcon },
];

const WHY_CHOOSE = [
  {
    icon: ShieldCheck,
    title: "Secure Purchases",
    description: "Every checkout is protected with encrypted payments and verified seller payouts.",
  },
  {
    icon: Download,
    title: "Instant Downloads",
    description: "Get access to your files right after purchase, with no waiting or shipping delays.",
  },
  {
    icon: Store,
    title: "Creator-Friendly Tools",
    description: "Creators get simple publishing, sales insights, and direct control over their catalog.",
  },
  {
    icon: BadgeCheck,
    title: "Transparent Product Info",
    description: "Browse clear previews, file specs, ratings, and honest reviews before you buy.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Search,
    title: "Discover",
    description: "Search templates, UI kits, e-books, and graphics by name, creator, or software.",
  },
  {
    step: "02",
    icon: ShoppingBag,
    title: "Buy securely",
    description: "Check out in a few clicks and support independent creators directly.",
  },
  {
    step: "03",
    icon: Zap,
    title: "Download instantly",
    description: "Your files are available immediately in your account, ready to put to work.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  actionHref = "/explore",
  actionLabel = "View all",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-gray-600">{subtitle}</p>}
      </div>
      <motion.div whileHover={{ x: 3 }}>
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          {actionLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.div>
    </div>
  );
}

function ProductGrid({
  products,
  loading,
  badge,
  showSales = false,
  columns = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  products: ProductView[];
  loading: boolean;
  badge?: string;
  showSales?: boolean;
  columns?: string;
}) {
  if (loading) {
    return (
      <div className={`grid grid-cols-1 gap-6 ${columns}`}>
        {Array.from({ length: 3 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        No products available right now. Check back soon.
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 gap-6 ${columns}`}>
      {products.map((product) => (
        <ProductCard
          key={product._id}
          product={product}
          badge={badge}
          showSales={showSales}
        />
      ))}
    </div>
  );
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < Math.round(rating) ? "fill-amber-400" : "text-gray-300"}`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: FeaturedReview }) {
  return (
    <motion.figure
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22 }}
      className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <Quote className="h-6 w-6 text-indigo-200" />
      <div className="mt-3">
        <ReviewStars rating={review.rating} />
      </div>
      <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-gray-700">
        “{review.comment}”
      </blockquote>
      <figcaption className="mt-5 border-t border-gray-100 pt-4">
        <p className="text-sm font-semibold text-gray-900">
          {review.reviewerName || "Verified Buyer"}
        </p>
        <p className="text-xs text-indigo-600">on {review.productName || "PixelMart product"}</p>
      </figcaption>
    </motion.figure>
  );
}

function HeroCollage({ products, loading }: { products: ProductView[]; loading: boolean }) {
  const pool = useMemo(() => {
    if (products.length === 0) return [];
    return [...products].sort((a, b) => (b.totalSales || 0) - (a.totalSales || 0));
  }, [products]);

  return (
    <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4">
      {COLLAGE_TYPES.map(({ label, icon: Icon }, index) => {
        const match =
          pool.find((p) =>
            [...(p.tags || []), p.name, p.categoryName].some((text) =>
              label === "Templates"
                ? /template|slide|deck/i.test(text)
                : label === "UI Kits"
                  ? /ui kit|dashboard|figma/i.test(text)
                  : label === "E-books"
                    ? /guide|playbook|e-book/i.test(text)
                    : /icon|illustration|gradient/i.test(text),
            ),
          ) || pool[index];
        const thumbnail = match?.thumbnail;

        return (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
            whileHover={{ y: -6, scale: 1.02 }}
            className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-xl backdrop-blur"
          >
            <div className="aspect-[5/4] bg-gradient-to-br from-indigo-100 to-purple-100">
              {!loading && thumbnail ? (
                <img
                  src={thumbnail}
                  alt={`${label} preview`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-indigo-300">
                  <Icon className="h-12 w-12" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 bg-white px-3 py-2.5 text-sm font-semibold text-gray-900">
              <Icon className="h-4 w-4 text-indigo-600" />
              {label}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchHomeData()
      .then((result) => {
        if (active) setData(result);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allProducts = useMemo(
    () => [...(data?.featured || []), ...(data?.trending || []), ...(data?.recentlyAdded || [])],
    [data],
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-indigo-600">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            PixelMart
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-gray-600 md:flex">
            <Link href="/explore" className="hover:text-indigo-600">Explore</Link>
            <Link href="#featured-creators" className="hover:text-indigo-600">Creators</Link>
            <Link href="#how-it-works" className="hover:text-indigo-600">How It Works</Link>
            <Link href="#reviews" className="hover:text-indigo-600">Reviews</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-gray-700 hover:text-indigo-600">
              Log in
            </Link>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Get Started
              </Link>
            </motion.div>
          </div>
        </div>
      </header>

      {/* 1. Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
              <Sparkles className="h-3.5 w-3.5" />
              Handcrafted digital assets from independent creators
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Discover digital products that move your work forward
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-indigo-100">
              Find templates, UI kits, e-books, graphics, and source code from creators around the
              world. Buy once, download instantly, and build something great.
            </p>
            <div className="mt-8 max-w-xl">
              <SearchBox />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-md transition-colors hover:bg-indigo-50"
                >
                  Explore Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <span className="text-xs text-indigo-200">
                Search by name, creator, software, or asset type
              </span>
            </div>
          </div>
          <HeroCollage products={allProducts} loading={loading} />
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 lg:px-8">
        {/* 2. Featured Products */}
        <SectionReveal id="featured">
          <SectionHeading
            eyebrow="Handpicked"
            title="Featured Products"
            subtitle="Six approved digital assets selected to help you work smarter and ship faster."
          />
          <ProductGrid products={data?.featured || []} loading={loading} />
        </SectionReveal>

        {/* 3. Trending Products */}
        <SectionReveal id="trending">
          <SectionHeading
            eyebrow="Most popular"
            title="Trending Products"
            subtitle="The best-selling downloads ranked by total sales across PixelMart."
            actionHref="/explore?sort=best-selling"
            actionLabel="Explore trending"
          />
          <ProductGrid
            products={(data?.trending || []).slice(0, 4)}
            loading={loading}
            badge="Trending"
            showSales
            columns="sm:grid-cols-2 lg:grid-cols-4"
          />
        </SectionReveal>

        {/* 4. Featured Creators */}
        <SectionReveal id="featured-creators">
          <SectionHeading
            eyebrow="Meet the makers"
            title="Featured Creators"
            subtitle="Independent designers, developers, and writers publishing quality assets."
            actionLabel="Browse products"
          />
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-36 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : data?.creators.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.creators.map((creator) => (
                <motion.div
                  key={creator.userId}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <img
                    src={creator.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}`}
                    alt={creator.name}
                    loading="lazy"
                    className="h-16 w-16 rounded-full border border-gray-100 object-cover"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-gray-900">{creator.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                      <Layers className="h-4 w-4 text-indigo-500" />
                      {creator.publishedProductCount} published{" "}
                      {creator.publishedProductCount === 1 ? "product" : "products"}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
              Featured creators will appear here once they publish approved products.
            </div>
          )}
        </SectionReveal>

        {/* 5. Why Choose PixelMart */}
        <SectionReveal id="why-us">
          <SectionHeading
            eyebrow="The PixelMart difference"
            title="Why Choose PixelMart"
            subtitle="Built for buyers who value quality and creators who deserve a fair marketplace."
            actionHref="/register"
            actionLabel="Join PixelMart"
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE.map(({ icon: Icon, title, description }) => (
              <motion.div
                key={title}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.22 }}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>
              </motion.div>
            ))}
          </div>
        </SectionReveal>

        {/* 6. Customer Reviews */}
        <SectionReveal id="reviews">
          <SectionHeading
            eyebrow="Community voices"
            title="Customer Reviews"
            subtitle="Real feedback from buyers who downloaded and used PixelMart products."
          />
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-52 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : data?.reviews.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {data.reviews.slice(0, 4).map((review) => (
                <ReviewCard key={review._id} review={review} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
              No customer reviews have been published yet. Reviews from verified buyers will show up
              here as soon as they are submitted.
            </div>
          )}
        </SectionReveal>

        {/* 7. How It Works */}
        <SectionReveal id="how-it-works">
          <SectionHeading
            eyebrow="Simple process"
            title="How It Works"
            subtitle="From discovery to download in three straightforward steps."
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
              <motion.div
                key={step}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.22 }}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-3xl font-extrabold text-indigo-100">{step}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>
              </motion.div>
            ))}
          </div>
        </SectionReveal>

        {/* 8. Recently Added Products */}
        <SectionReveal id="recently-added">
          <SectionHeading
            eyebrow="Fresh drops"
            title="Recently Added Products"
            subtitle="The newest approved assets added to the PixelMart catalog."
            actionHref="/explore?sort=newest"
            actionLabel="See all new"
          />
          <ProductGrid
            products={data?.recentlyAdded || []}
            loading={loading}
            badge="New"
            columns="sm:grid-cols-2 lg:grid-cols-4"
          />
        </SectionReveal>

        {/* Call to action */}
        <SectionReveal className="rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-700 px-8 py-12 text-center text-white">
          <div className="mx-auto flex max-w-2xl flex-col items-center">
            <Users className="h-8 w-8 text-indigo-200" />
            <h2 className="mt-4 text-3xl font-bold">Ready to find your next asset?</h2>
            <p className="mt-3 text-sm text-indigo-100">
              Explore thousands of creator-made digital products or start selling your own today.
            </p>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="mt-6">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-md hover:bg-indigo-50"
              >
                Explore Products
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>
        </SectionReveal>
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-gray-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-indigo-600">
            <Sparkles className="h-4 w-4" />
            PixelMart
          </div>
          <p>© {new Date().getFullYear()} PixelMart. Digital products by creators, for creators.</p>
          <div className="flex items-center gap-5">
            <Link href="/explore" className="hover:text-indigo-600">Explore</Link>
            <Link href="/login" className="hover:text-indigo-600">Log in</Link>
            <Link href="/register" className="hover:text-indigo-600">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
