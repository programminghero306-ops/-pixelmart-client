import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const uri = process.env.DATABASE_URL || "";
const client = new MongoClient(uri);
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "https://pixelmart-client-sigma.vercel.app",
  trustedOrigins: [
    "https://pixelmart-client-sigma.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ],
  advanced: {
    cookiePrefix: "pixelmart",
    useSecureCookies: process.env.NODE_ENV === "production" || !!process.env.BETTER_AUTH_URL?.includes("https"),
    crossSubDomainCookies: {
      enabled: false,
    },
  },
  cookies: {
    sessionToken: {
      attributes: {
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production" || !!process.env.BETTER_AUTH_URL?.includes("https"),
        httpOnly: true,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },
  plugins: [jwt()],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "buyer",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        input: true,
      },
      sellerApplication: {
        type: "string",
        required: false,
        input: true,
      },
      wishlist: {
        type: "string[]",
        required: false,
        defaultValue: [],
        input: true,
      },
    },
  },
});

