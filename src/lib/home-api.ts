export interface ApiProduct {
  _id: string;
  name: string;
  slug: string;
  category?: string | { _id?: string; name?: string; slug?: string } | null;
  shortDescription?: string;
  thumbnail: string;
  fileType?: string;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  totalSales?: number;
  tags?: string[];
  sellerId?: string;
  createdAt?: string;
  status?: string;
  seller?: { id?: string; name?: string | null };
}

export interface ProductView extends ApiProduct {
  categoryName: string;
  categorySlug?: string;
  sellerName: string;
}

export interface FeaturedCreator {
  userId: string;
  name: string;
  image?: string | null;
  publishedProductCount: number;
}

export interface FeaturedReview {
  _id: string;
  productId?: string;
  productName?: string;
  reviewerName?: string;
  buyerId?: string;
  rating: number;
  comment: string;
  createdAt?: string;
  date?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  isActive?: boolean;
}

export interface HomeStats {
  products: number;
  creators: number;
  categories: number;
}

export interface HomeData {
  featured: ProductView[];
  trending: ProductView[];
  recentlyAdded: ProductView[];
  creators: FeaturedCreator[];
  reviews: FeaturedReview[];
  categories: Category[];
  stats: HomeStats;
  error?: boolean;
}

// Same-origin proxy to `${NEXT_PUBLIC_API_URL}/api/v1/*` so browser CORS rules
// cannot block the home page when it is opened from a non-CLIENT_URL origin.
const PROXY_BASE = "/api/home";

export function apiUrl(path: string) {
  const clean = path.replace(/^\/+/, "");
  return `${PROXY_BASE}/${clean}`;
}

let hadError = false;

interface ApiEnvelope {
  success?: boolean;
  data?: unknown;
  meta?: { total?: unknown };
}

async function fetchApiJson(path: string): Promise<ApiEnvelope | null> {
  try {
    const res = await fetch(apiUrl(path), { cache: "no-store" });
    if (!res.ok) {
      hadError = true;
      console.error(`Failed to fetch ${path}: HTTP ${res.status}`);
      return null;
    }
    return (await res.json()) as ApiEnvelope;
  } catch (err) {
    hadError = true;
    console.error(`Failed to fetch ${path}:`, err);
    return null;
  }
}

async function fetchApiList<T>(path: string): Promise<T[]> {
  const body = await fetchApiJson(path);
  return Array.isArray(body?.data) ? (body.data as T[]) : [];
}

async function fetchApiTotal(path: string): Promise<number> {
  const body = await fetchApiJson(path);
  const total = Number(body?.meta?.total ?? 0);
  return Number.isFinite(total) && total >= 0 ? total : 0;
}

function categoryId(value: ApiProduct["category"]): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && value._id) return value._id;
  return "";
}

function prettySellerName(sellerId?: string): string {
  if (!sellerId) return "PixelMart Creator";
  const cleaned = sellerId.replace(/^demo-seller-/, "").replace(/[-_]+/g, " ");
  return (
    cleaned
      .split(" ")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "PixelMart Creator"
  );
}

export async function fetchHomeData(): Promise<HomeData> {
  hadError = false;
  const [featuredRaw, trendingRaw, recentRaw, creators, reviews, categories, productTotal] =
    await Promise.all([
      fetchApiList<ApiProduct>("/products/featured"),
      fetchApiList<ApiProduct>("/products/trending"),
      fetchApiList<ApiProduct>("/products?sort=newest&limit=4"),
      fetchApiList<FeaturedCreator>("/creators/featured"),
      fetchApiList<FeaturedReview>("/reviews/featured"),
      fetchApiList<Category>("/categories"),
      fetchApiTotal("/products?limit=1"),
    ]);

  const activeCategories = categories.filter((c) => c.isActive !== false);
  const categoryNames = new Map(activeCategories.map((c) => [c._id, c.name]));
  const categorySlugs = new Map(activeCategories.map((c) => [c._id, c.slug]));
  const creatorNames = new Map(creators.map((c) => [c.userId, c.name]));

  const decorate = (product: ApiProduct): ProductView => {
    const inlineCategory =
      typeof product.category === "object" && product.category?.name ? product.category.name : undefined;
    const inlineSlug =
      typeof product.category === "object" && product.category?.slug ? product.category.slug : undefined;
    const key = categoryId(product.category);
    return {
      ...product,
      categoryName: inlineCategory || categoryNames.get(key) || "Digital Asset",
      categorySlug: inlineSlug || categorySlugs.get(key),
      sellerName:
        product.seller?.name ||
        (product.sellerId ? creatorNames.get(product.sellerId) : undefined) ||
        prettySellerName(product.sellerId),
    };
  };

  return {
    featured: featuredRaw.slice(0, 6).map(decorate),
    trending: trendingRaw.map(decorate),
    recentlyAdded: recentRaw.slice(0, 4).map(decorate),
    creators,
    reviews,
    categories: activeCategories,
    stats: {
      products: productTotal,
      creators: creators.length,
      categories: activeCategories.length,
    },
    error: hadError,
  };
}
