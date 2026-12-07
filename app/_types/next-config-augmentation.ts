declare module "next" {
  interface NextConfig {
    serverActions?: {
      bodySizeLimit?: number | string;
      allowedOrigins?: string[];
    };
  }
}

export {};
