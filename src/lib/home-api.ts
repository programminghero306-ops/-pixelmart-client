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
}

export interface HomeData {
  featured: ProductView[];
  trending: ProductView[];
  recentlyAdded: ProductView[];
  creators: FeaturedCreator[];
  reviews: FeaturedReview[];
  categories: Category[];
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
const API_V1 = `${API_BASE}/api/v1`;

export function apiUrl(path: string) {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${API_V1}${clean}`;
}

async function fetchApiList<T>(path: string): Promise<T[]> {
  try {
    const res = await fetch(apiUrl(path), { cache: "no-store" });
    if (!res.ok) return [];
    const body = (await res.json()) as { success?: boolean; data?: unknown };
    return Array.isArray(body.data) ? (body.data as T[]) : [];
  } catch (err) {
    console.error(`Failed to fetch ${path}:`, err);
    return [];
  }
}

function categoryId(value: ApiProduct["category"]): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && value._id) return value._id;
  return "";
}

function prettySellerName(sellerId?: string): string {
  if (!sellerId) return "PixelMart Creator";
  const cleaned = sellerId.replace(/^demo-seller-/, "").replace(/[-_]+/g, " ");
  return cleaned
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "PixelMart Creator";
}

export async function fetchHomeData(): Promise<HomeData> {
  const [featuredRaw, trendingRaw, recentRaw, creators, reviews, categories] = await Promise.all([
    fetchApiList<ApiProduct>("/products/featured"),
    fetchApiList<ApiProduct>("/products/trending"),
    fetchApiList<ApiProduct>("/products?sort=newest&limit=4"),
    fetchApiList<FeaturedCreator>("/creators/featured"),
    fetchApiList<FeaturedReview>("/reviews/featured"),
    fetchApiList<Category>("/categories"),
  ]);

  const categoryNames = new Map(categories.map((c) => [c._id, c.name]));
  const creatorNames = new Map(creators.map((c) => [c.userId, c.name]));

  const decorate = (product: ApiProduct): ProductView => {
    const inlineCategory =
      typeof product.category === "object" && product.category?.name ? product.category.name : undefined;
    return {
      ...product,
      categoryName:
        inlineCategory || categoryNames.get(categoryId(product.category)) || "Digital Asset",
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
    categories,
  };
}
