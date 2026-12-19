export type Media = {
  id: number; url: string; alternativeText?: string | null; width?: number | null; height?: number | null;
  formats?: Record<string, { url: string; width: number; height: number }> | null;
};
export type Seo = {
  metaTitle?: string | null; metaDescription?: string | null; keywords?: string | null; metaRobots?: string | null;
  canonicalURL?: string | null; preventIndexing?: boolean | null; metaImage?: Media | null; structuredData?: unknown;
  openGraph?: { ogTitle?: string | null; ogDescription?: string | null; ogImage?: Media | null; ogType?: string | null } | null;
};
export type LinkT = { label: string; url: string; isExternal?: boolean; openInNewTab?: boolean; variant?: string };
export type Block = { type: string; level?: number; format?: string; children?: Block[]; text?: string; url?: string; bold?: boolean; italic?: boolean; underline?: boolean };
export type Doc = { id: number; documentId: string; locale?: string; createdAt?: string; updatedAt?: string; publishedAt?: string };

export type Category = Doc & { name: string; slug: string; description?: string | null; image?: Media | null; categoryType: string; season?: string | null; seo?: Seo | null };
export type FabricBrand = Doc & { name: string; slug: string; tagline?: string | null; description?: Block[] | null; logo?: Media | null; coverImage?: Media | null; country?: string | null; website?: string | null; seo?: Seo | null; fabrics?: Fabric[] };
export type Fabric = Doc & {
  name: string; slug: string; code?: string | null; description?: string | null; season: string; composition?: string | null; color?: string | null;
  colorHex?: string | null; pattern?: string | null; weightGsm?: number | null; originCountry?: string | null; widthCm?: number | null;
  pricePerMeter: number; metersPerThobe?: number | null; images?: Media[] | null; swatch?: Media | null; stockMeters?: number | null;
  isAvailable: boolean; isCustomizable: boolean; sellByMeter: boolean; isFeatured?: boolean; careInstructions?: string | null;
  brand?: FabricBrand | null; categories?: Category[]; seo?: Seo | null;
};
export type Product = Doc & {
  name: string; slug: string; sku?: string | null; productType: string; thobeStyle?: string | null; season?: string | null;
  shortDescription?: string | null; description?: Block[] | null; price: number; compareAtPrice?: number | null; images?: Media[] | null;
  categories?: Category[]; isCustomizable: boolean; defaultFabric?: Fabric | null; sizes?: { size: string; stock: number; priceDelta: number }[];
  leadTimeDays?: number | null; specifications?: { label: string; value: string }[]; badge?: string | null; seo?: Seo | null; relatedProducts?: Product[];
};
export type Service = Doc & { title: string; slug: string; summary?: string | null; description?: Block[] | null; icon?: Media | null; image?: Media | null; highlights?: { title: string; text?: string | null }[]; priceFrom?: number | null; bookingType: string; ctaLabel?: string | null; faqs?: Faq[]; seo?: Seo | null };
export type Faq = Doc & { question: string; answer: string; group?: string };
export type Testimonial = Doc & { name: string; subtitle?: string | null; quote: string; rating?: number | null; avatar?: Media | null };
export type OpeningHours = { day: string; isClosed?: boolean; opensAt?: string | null; closesAt?: string | null; opensAt2?: string | null; closesAt2?: string | null };
export type TailorShop = Doc & {
  name: string; slug: string; shortDescription?: string | null; description?: Block[] | null; logo?: Media | null; coverImage?: Media | null; gallery?: Media[] | null;
  address?: { line1?: string | null; district?: string | null; city?: string | null; region?: string | null; postalCode?: string | null } | null;
  geo?: { latitude?: number | null; longitude?: number | null; googleMapsUrl?: string | null } | null; phone?: string | null; whatsapp?: string | null;
  email?: string | null; website?: string | null; openingHours?: OpeningHours[]; specialties?: { title: string; text?: string | null }[];
  priceRange?: string | null; isVerified?: boolean; isFeatured?: boolean; rating?: number | null; reviewCount?: number | null; seo?: Seo | null;
  acceptsOnlineOrders?: boolean | null; tailoringPrice?: number | null; leadTimeDays?: number | null; establishedYear?: number | null; completedOrders?: number | null;
};
export type Article = Doc & { title: string; slug: string; excerpt?: string | null; coverImage?: Media | null; content?: Block[] | null; authorName?: string | null; readingTimeMinutes?: number | null; category?: { name: string; slug: string } | null; seo?: Seo | null };
export type Page = Doc & { title: string; slug: string; template: string; excerpt?: string | null; coverImage?: Media | null; sections?: Section[]; seo?: Seo | null };
export type Section = { __component: string; id: number; [key: string]: unknown };
export type MenuItem = { label: string; url: string; image?: Media | null; children?: LinkT[] };
export type Global = Doc & {
  siteName: string; tagline?: string | null; announcementBar?: string | null; logo?: Media | null; logoLight?: Media | null; favicon?: Media | null;
  headerMenu?: MenuItem[]; footerColumns?: { title: string; links?: LinkT[] }[]; footerText?: string | null;
  contact?: { phone?: string | null; whatsapp?: string | null; email?: string | null; address?: string | null; googleMapsUrl?: string | null; workingHours?: string | null } | null;
  socialLinks?: { platform: string; url: string }[]; commercialRegistration?: string | null; vatNumber?: string | null; defaultSeo?: Seo | null;
};
export type StoreSettings = { currency: string; vatRate: number; pricesIncludeVat: boolean; deliveryEnabled: boolean; pickupEnabled: boolean; shippingFlatFee: number; freeShippingThreshold: number; allowCashOnDelivery: boolean; onlinePaymentEnabled: boolean };

export type DesignerOption = { code: string; label: string; description?: string | null; image?: Media | null; priceDelta: number; isDefault: boolean };
export type DesignerStep = { key: string; title: string; description?: string | null; stepOrder: number; selectionType: "single" | "text"; required: boolean; icon?: Media | null; options: DesignerOption[] };
export type CustomizerConfig = {
  locale: string;
  fabric: { documentId: string; name: string; slug: string; code?: string | null; color?: string | null; colorHex?: string | null; season: string; composition?: string | null; pricePerMeter: number; images?: Media[] | null; swatch?: Media | null; brand?: { documentId: string; name: string; slug: string; logo?: Media | null } | null } | null;
  styles: { documentId: string; name: string; slug: string; thobeStyle?: string | null; season?: string | null; tailoringFee: number; image?: Media | null }[];
  selectedStyle: string | null;
  steps: DesignerStep[];
  pricing: { currency: string; pricesIncludeVat: boolean; metersPerThobe: number; fabricCost: number; tailoringFee: number; startingPrice: number };
};
