"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Code2,
  Download,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Presentation,
  Quote,
  Search,
  ShieldCheck,
  Shapes,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import {
  ProductCard,
  ProductCardSkeleton,
  formatPrice,
  type ProductCardVariant,
} from "@/components/ProductCard";
import {
  SectionHeading,
  SectionReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/SectionReveal";
import {
  fetchHomeData,
  type FeaturedReview,
  type HomeData,
  type ProductView,
} from "@/lib/home-api";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "website-templates": LayoutTemplate,
  "presentation-templates": Presentation,
  "ui-kits": Layers,
  "source-code": Code2,
  graphics: ImageIcon,
  "e-books": BookOpen,
  icons: Shapes,
};

const WHY_CHOOSE = [
  {
    icon: ShieldCheck,
    title: "Secure Purchases",
    description: "Encrypted checkout and verified seller payouts on every single download.",
  },
  {
    icon: Download,
    title: "Instant Downloads",
    description: "Your files are ready the moment you pay. No queues, no shipping, no waiting.",
  },
  {
    icon: Store,
    title: "Creator-Friendly Tools",
    description: "Simple publishing, clear sales insights, and full control of your catalog.",
  },
  {
    icon: BadgeCheck,
    title: "Transparent Info",
    description: "Real previews, file specs, ratings, and honest reviews before you buy.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Search,
    title: "Discover your asset",
    description: "Browse curated templates, UI kits, e-books, and graphics by name, creator, or tool.",
  },
  {
    step: "02",
    icon: ShoppingBag,
    title: "Check out securely",
    description: "Buy in a few clicks with protected payments and support independent creators.",
  },
  {
    step: "03",
    icon: Zap,
    title: "Download instantly",
    description: "Get immediate access to your files and put them to work in minutes.",
  },
];

const BENTO_SPANS = [
  "sm:col-span-2 lg:col-span-6 lg:row-span-2",
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-3",
  "sm:col-span-2 lg:col-span-12",
];

function categoryIcon(slug?: string): LucideIcon {
  return (slug && CATEGORY_ICONS[slug]) || Sparkles;
}

function AmbientBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="ambient-grid absolute inset-0 opacity-70" />
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-violet-700/25 blur-[130px]" />
      <div className="absolute right-[-160px] top-[180px] h-[460px] w-[460px] rounded-full bg-cyan-500/15 blur-[130px]" />
      <div className="absolute left-[30%] top-[900px] h-[520px] w-[520px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
    </div>
  );
}

function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060612]/70 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-white">
          <span className="gradient-cta flex h-9 w-9 items-center justify-center rounded-xl">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          Pixel<span className="text-gradient">Mart</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
          <Link href="/explore" className="transition-colors hover:text-white">Explore</Link>
          <Link href="#categories" className="transition-colors hover:text-white">Categories</Link>
          <Link href="#featured-creators" className="transition-colors hover:text-white">Creators</Link>
          <Link href="#how-it-works" className="transition-colors hover:text-white">How It Works</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-semibold text-slate-200 transition-colors hover:text-white">
            Log in
          </Link>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Link
              href="/register"
              className="gradient-cta rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Get Started
            </Link>
          </motion.div>
        </div>
      </div>
    </header>
  );
}

function HeroStats({ stats, loading }: { stats: HomeData["stats"] | undefined; loading: boolean }) {
  const items = [
    { label: "Digital Assets", value: stats?.products },
    { label: "Creators", value: stats?.creators },
    { label: "Categories", value: stats?.categories },
  ];

  return (
    <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/10 pt-6 sm:gap-10">
      {items.map(({ label, value }) => (
        <div key={label}>
          {loading || value === undefined ? (
            <div className="h-8 w-14 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <p className="text-gradient text-2xl font-extrabold tracking-tight sm:text-3xl">
              {value}
            </p>
          )}
          <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-slate-400">{label}</p>
        </div>
      ))}
    </div>
  );
}

function HeroCollage({
  products,
  loading,
}: {
  products: ProductView[];
  loading: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const picks = useMemo(() => {
    const unique = new Map<string, ProductView>();
    for (const product of products) {
      if (!unique.has(product._id)) unique.set(product._id, product);
    }
    return Array.from(unique.values()).slice(0, 4);
  }, [products]);

  const positions = [
    "left-0 top-2 w-[58%] z-20 sm:w-[54%]",
    "right-0 top-14 w-[52%] z-10",
    "bottom-16 left-[5%] w-[50%] z-30",
    "bottom-0 right-[3%] w-[56%] z-20",
  ];

  return (
    <div className="relative mx-auto h-[400px] w-full max-w-[520px] sm:h-[470px] lg:h-[520px]">
      <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-violet-600/45 via-fuchsia-500/25 to-cyan-400/35 blur-[75px]" />
      <div className="absolute left-[15%] top-[12%] h-[76%] w-[70%] rounded-full border border-violet-300/15" />
      <div className="absolute left-[8%] top-[5%] h-[90%] w-[84%] rounded-full border border-cyan-300/10" />

      {positions.map((position, index) => {
        const product = picks[index];
        const Icon = categoryIcon(product?.categorySlug);
        return (
          <motion.div
            key={position}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 + index * 0.1 }}
            className={`absolute ${position}`}
          >
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -12 - index * 2, 0] }}
              transition={{
                duration: 6 + index * 0.8,
                repeat: Infinity,
                ease: "easeInOut",
                delay: index * 0.4,
              }}
            >
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="glass-card-strong glass-glow rounded-3xl p-2.5 shadow-2xl shadow-black/60"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500/30 via-fuchsia-500/20 to-cyan-500/25">
                  {loading ? (
                    <div className="h-full w-full animate-pulse bg-white/10" />
                  ) : product?.thumbnail ? (
                    <img
                      src={product.thumbnail}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-violet-200/70">
                      <Icon className="h-10 w-10" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080818]/70 via-transparent to-transparent" />
                </div>
                <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-white">
                      {loading ? "Loading..." : product?.name || "Digital asset"}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {loading ? "" : product?.categoryName || "PixelMart"}
                    </p>
                  </div>
                  {product && !loading && (
                    <span className="shrink-0 text-xs font-bold text-cyan-300">
                      {formatPrice(product.discountPrice ?? product.regularPrice)}
                    </span>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

function CategoryStrip({
  categories,
  loading,
}: {
  categories: HomeData["categories"];
  loading: boolean;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      {loading
        ? Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="glass-card h-[74px] w-44 shrink-0 animate-pulse rounded-2xl"
            />
          ))
        : categories.map((category) => {
            const Icon = categoryIcon(category.slug);
            return (
              <motion.div key={category._id} whileHover={{ y: -4, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href={`/explore?category=${encodeURIComponent(category.slug)}`}
                  className="glass-card glass-glow group flex w-48 snap-start items-center gap-3 rounded-2xl px-4 py-3.5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/35 to-cyan-400/25 text-violet-200 ring-1 ring-white/15">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {category.name}
                    </span>
                    <span className="block truncate text-[11px] text-slate-400">
                      Explore assets
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-cyan-300 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </Link>
              </motion.div>
            );
          })}
    </div>
  );
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-600"
          }`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: FeaturedReview }) {
  return (
    <motion.figure
      whileHover={{ y: -6 }}
      className="glass-card glass-glow flex h-full flex-col rounded-3xl p-6"
    >
      <Quote className="h-7 w-7 text-violet-400/60" />
      <div className="mt-4">
        <ReviewStars rating={review.rating} />
      </div>
      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-300">
        “{review.comment}”
      </blockquote>
      <figcaption className="mt-6 border-t border-white/10 pt-4">
        <p className="text-sm font-semibold text-white">{review.reviewerName || "Verified Buyer"}</p>
        <p className="mt-0.5 text-xs text-cyan-300/80">
          on {review.productName || "PixelMart product"}
        </p>
      </figcaption>
    </motion.figure>
  );
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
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
  }, [reloadKey]);

  const allProducts = useMemo(
    () => [...(data?.featured || []), ...(data?.trending || []), ...(data?.recentlyAdded || [])],
    [data],
  );

  const collageProducts = useMemo(() => {
    const unique = new Map<string, ProductView>();
    for (const product of [...(data?.trending || []), ...(data?.featured || [])]) {
      if (!unique.has(product._id)) unique.set(product._id, product);
    }
    return Array.from(unique.values()).sort((a, b) => (b.totalSales || 0) - (a.totalSales || 0));
  }, [data]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100"
      >
        <AmbientBackground />
        <Navbar />

        {!loading && data?.error && (
          <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/30 px-5 py-3 text-sm text-amber-200">
              <span>Some live data could not be loaded from the PixelMart API.</span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setReloadKey((k) => k + 1)}
                className="rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/20"
              >
                Retry
              </motion.button>
            </div>
          </div>
        )}

        {/* 1. Hero */}
        <section className="relative">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-16 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pb-24 lg:pt-24">
            <div className="lg:col-span-7">
              <motion.span
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-violet-200 backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                {data?.stats.products || 20}+ premium digital assets
              </motion.span>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="mt-7 text-5xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-6xl xl:text-[4.5rem]"
              >
                Discover digital products that{" "}
                <span className="text-gradient">level up</span> your craft
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.15 }}
                className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
              >
                Handpicked templates, UI kits, e-books, graphics, and source code from independent
                creators. Buy once, download instantly, and build something remarkable.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.22 }}
                className="mt-9 max-w-xl"
              >
                <SearchBox />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.29 }}
                className="mt-6 flex flex-wrap items-center gap-3"
              >
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  <Link
                    href="/explore"
                    className="gradient-cta inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white"
                  >
                    Explore Products
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  <Link
                    href="/become-seller"
                    className="glass-card rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-violet-400/45 hover:bg-white/[0.08]"
                  >
                    Become a Seller
                  </Link>
                </motion.div>
              </motion.div>

              <HeroStats stats={data?.stats} loading={loading} />
            </div>

            <div className="lg:col-span-5">
              <HeroCollage products={collageProducts} loading={loading} />
            </div>
          </div>
        </section>

        <main className="relative mx-auto max-w-7xl space-y-24 px-4 pb-20 sm:px-6 lg:px-8 lg:space-y-28">
          {/* 2. Category strip */}
          <SectionReveal id="categories">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
                  Browse by category
                </p>
                <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                  Find your next <span className="text-gradient">toolkit</span>
                </h2>
              </div>
              <Link
                href="/explore"
                className="hidden items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white sm:inline-flex"
              >
                All categories
                <ArrowRight className="h-4 w-4 text-cyan-300" />
              </Link>
            </div>
            <CategoryStrip categories={data?.categories || []} loading={loading} />
          </SectionReveal>

          {/* 3. Featured Products — bento grid */}
          <SectionReveal id="featured">
            <SectionHeading
              eyebrow="Handpicked"
              title="Featured"
              highlight="Products"
              subtitle="Six standout digital assets selected for quality, craft, and real-world usefulness."
              actionHref="/explore"
              actionLabel="View all products"
            />
            <StaggerContainer className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[235px]">
              {loading
                ? BENTO_SPANS.map((span, i) => (
                    <StaggerItem key={i} className={span}>
                      <ProductCardSkeleton variant={i === 0 ? "spotlight" : i === 5 ? "wide" : "default"} />
                    </StaggerItem>
                  ))
                : (data?.featured || []).slice(0, 6).map((product, i) => {
                    const variant: ProductCardVariant =
                      i === 0 ? "spotlight" : i === 5 ? "wide" : "default";
                    return (
                      <StaggerItem key={product._id} className={BENTO_SPANS[i]}>
                        <ProductCard product={product} variant={variant} />
                      </StaggerItem>
                    );
                  })}
            </StaggerContainer>
          </SectionReveal>

          {/* 4. Trending Products — horizontal row with rank numbers */}
          <SectionReveal id="trending">
            <SectionHeading
              eyebrow="Most popular"
              title="Trending"
              highlight="Now"
              subtitle="Ranked by total sales across the marketplace. Swipe to explore the top sellers."
              actionHref="/explore?sort=best-selling"
              actionLabel="Explore trending"
            />
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-6 pt-10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="w-[280px] shrink-0 sm:w-[320px]">
                      <ProductCardSkeleton variant="compact" />
                    </div>
                  ))
                : (data?.trending || []).map((product, i) => (
                    <div
                      key={product._id}
                      className="relative w-[280px] shrink-0 snap-start sm:w-[320px]"
                    >
                      <span
                        aria-hidden="true"
                        className="outline-rank pointer-events-none absolute -top-10 left-2 z-0 select-none text-7xl font-black leading-none"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="relative z-10">
                        <ProductCard
                          product={product}
                          variant="compact"
                          badge="Trending"
                          showSales
                        />
                      </div>
                    </div>
                  ))}
            </div>
          </SectionReveal>

          {/* 5. Featured Creators */}
          <SectionReveal id="featured-creators">
            <SectionHeading
              eyebrow="Meet the makers"
              title="Featured"
              highlight="Creators"
              subtitle="Independent designers, developers, and writers behind the PixelMart catalog."
            />
            <StaggerContainer className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <StaggerItem key={i}>
                      <div className="glass-card h-32 animate-pulse rounded-3xl" />
                    </StaggerItem>
                  ))
                : (data?.creators || []).map((creator) => (
                    <StaggerItem key={creator.userId}>
                      <motion.div
                        whileHover={{ y: -6 }}
                        className="glass-card glass-glow flex h-full items-center gap-5 rounded-3xl p-6"
                      >
                        <div className="rounded-full bg-gradient-to-tr from-violet-500 via-fuchsia-400 to-cyan-400 p-[3px] shadow-[0_0_28px_-6px_rgba(139,92,246,0.8)]">
                          <img
                            src={
                              creator.image ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}`
                            }
                            alt={creator.name}
                            loading="lazy"
                            className="h-16 w-16 rounded-full object-cover ring-2 ring-[#080818]"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-bold text-white">{creator.name}</h3>
                          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-400">
                            <Layers className="h-4 w-4 text-cyan-300" />
                            <span className="font-semibold text-violet-200">
                              {creator.publishedProductCount}
                            </span>{" "}
                            published{" "}
                            {creator.publishedProductCount === 1 ? "product" : "products"}
                          </p>
                        </div>
                      </motion.div>
                    </StaggerItem>
                  ))}
            </StaggerContainer>
          </SectionReveal>

          {/* 6. Why Choose PixelMart */}
          <SectionReveal id="why-us">
            <SectionHeading
              eyebrow="The PixelMart difference"
              title="Built for"
              highlight="Creators & Buyers"
              subtitle="Everything you need to discover, buy, and publish digital assets with confidence."
            />
            <StaggerContainer className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_CHOOSE.map(({ icon: Icon, title, description }) => (
                <StaggerItem key={title}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    className="glass-card glass-glow h-full rounded-3xl p-6"
                  >
                    <div className="gradient-cta flex h-12 w-12 items-center justify-center rounded-2xl text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-white">{title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{description}</p>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </SectionReveal>

          {/* 7. How It Works — numbered steps with connecting line */}
          <SectionReveal id="how-it-works">
            <SectionHeading
              eyebrow="Simple process"
              title="How It"
              highlight="Works"
              subtitle="From finding the right asset to putting it to work in three effortless steps."
            />
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute left-[16%] right-[16%] top-10 hidden h-[2px] bg-gradient-to-r from-violet-500/80 via-fuchsia-500/80 to-cyan-400/80 shadow-[0_0_18px_rgba(139,92,246,0.8)] md:block"
              />
              <StaggerContainer className="relative grid grid-cols-1 gap-6 md:grid-cols-3">
                {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
                  <StaggerItem key={step}>
                    <div className="flex flex-col items-center text-center">
                      <div className="glass-card-strong relative z-10 flex h-20 w-20 items-center justify-center rounded-3xl border-violet-400/35 shadow-[0_0_35px_-10px_rgba(139,92,246,0.8)]">
                        <Icon className="h-7 w-7 text-cyan-300" />
                        <span className="gradient-cta absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-extrabold text-white">
                          {step}
                        </span>
                      </div>
                      <motion.div
                        whileHover={{ y: -5 }}
                        className="glass-card glass-glow mt-6 w-full rounded-3xl p-6"
                      >
                        <h3 className="text-lg font-bold text-white">{title}</h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{description}</p>
                      </motion.div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </SectionReveal>

          {/* 8. Customer Reviews — hidden gracefully when empty */}
          {!loading && (data?.reviews.length || 0) > 0 && (
            <SectionReveal id="reviews">
              <SectionHeading
                eyebrow="Community voices"
                title="Loved by"
                highlight="Buyers"
                subtitle="Real feedback from creators using PixelMart assets in their work."
              />
              <StaggerContainer className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {(data?.reviews || []).slice(0, 4).map((review) => (
                  <StaggerItem key={review._id}>
                    <ReviewCard review={review} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </SectionReveal>
          )}

          {/* 9. Recently Added Products */}
          <SectionReveal id="recently-added">
            <SectionHeading
              eyebrow="Fresh drops"
              title="Recently"
              highlight="Added"
              subtitle="The newest approved assets to land on PixelMart."
              actionHref="/explore?sort=newest"
              actionLabel="See all new"
            />
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="w-[280px] shrink-0 sm:w-[320px]">
                      <ProductCardSkeleton variant="compact" />
                    </div>
                  ))
                : (data?.recentlyAdded || []).map((product) => (
                    <div key={product._id} className="w-[280px] shrink-0 snap-start sm:w-[320px]">
                      <ProductCard product={product} variant="compact" badge="New" />
                    </div>
                  ))}
            </div>
          </SectionReveal>

          {/* Final CTA banner */}
          <SectionReveal>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-fuchsia-600 to-cyan-500 p-8 shadow-[0_25px_70px_-25px_rgba(139,92,246,0.85)] sm:p-12">
              <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-indigo-900/30 blur-3xl" />
              <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    <Users className="h-3.5 w-3.5" />
                    For independent creators
                  </span>
                  <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                    Start selling your digital products today
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                    Publish your templates, UI kits, e-books, or graphics and reach buyers worldwide
                    with instant payouts and creator-first tools.
                  </p>
                </div>
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} className="shrink-0">
                  <Link
                    href="/become-seller"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-violet-700 shadow-xl transition-colors hover:bg-violet-50"
                  >
                    Become a Seller
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </motion.div>
              </div>
            </div>
          </SectionReveal>
        </main>

        <footer className="relative border-t border-white/10 bg-[#050510]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="gradient-cta flex h-7 w-7 items-center justify-center rounded-lg">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </span>
              Pixel<span className="text-gradient">Mart</span>
            </div>
            <p>© {new Date().getFullYear()} PixelMart. Digital products by creators, for creators.</p>
            <div className="flex items-center gap-5">
              <Link href="/explore" className="transition-colors hover:text-white">Explore</Link>
              <Link href="/become-seller" className="transition-colors hover:text-white">Sell</Link>
              <Link href="/login" className="transition-colors hover:text-white">Log in</Link>
            </div>
          </div>
        </footer>
      </motion.div>
    </MotionConfig>
  );
}
