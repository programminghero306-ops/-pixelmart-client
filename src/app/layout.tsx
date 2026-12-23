import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { CompareBar } from "@/components/CompareBar";
import { CompareProvider } from "@/lib/compare";
import { CouponProvider } from "@/lib/coupon";
import { WishlistProvider } from "@/lib/wishlist";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "PixelMart — Premium Digital Assets for Creators",
  description:
    "Discover templates, UI kits, e-books, graphics, and source code from independent creators. Buy once, download instantly.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Toaster position="top-right" />
        <CompareProvider>
          <CouponProvider>
            <WishlistProvider>{children}</WishlistProvider>
          </CouponProvider>
          <CompareBar />
        </CompareProvider>
      </body>
    </html>
  );
}
