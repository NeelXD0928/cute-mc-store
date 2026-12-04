export type MinecraftEdition = "Java" | "Bedrock";

export interface PlayerSession {
  username: string;
  edition: MinecraftEdition;
}

export interface StoreItemData {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  price: number;
  discountPrice: number | null;
  isFeatured: boolean;
  isVisible: boolean;
  sortOrder: number;
  sectionId: string;
}

export interface StoreSectionData {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  isVisible: boolean;
  items: StoreItemData[];
}

export interface CustomSectionData {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  badgeText: string;
  buttonText: string;
  buttonUrl: string;
  imageUrl: string;
  placement: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface SiteSettingsData {
  id: string;
  siteName: string;
  logoUrl: string;
  heroBannerUrl: string;
  serverIp: string;
  javaPort: string;
  bedrockIp: string;
  bedrockPort: string;
  discordUrl: string;
  currencySymbol: string;
  accentColor: string;
  announcementEnabled: boolean;
  announcementBadge: string;
  announcementText: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  navStoreLabel: string;
  navDiscordLabel: string;
  navLoginLabel: string;
  navCartLabel: string;
  featuredSectionTitle: string;
  featuredSectionSubtitle: string;
  footerText: string;
  footerDisclaimer: string;
  qrCodeUrl: string;
  paymentReceiverLabel: string;
  checkoutTitle: string;
  checkoutSubtitle: string;
  checkoutInstruction1: string;
  checkoutInstruction2: string;
  checkoutInstruction3: string;
  discordTicketUrl: string;
}

export interface CartItem {
  id: string;
  title: string;
  imageUrl: string;
  price: number;
  discountPrice: number | null;
  quantity: number;
  sectionName?: string;
}

export interface OrderItemData {
  id: string;
  itemId: string | null;
  itemTitle: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderData {
  id: string;
  orderCode: string;
  username: string;
  edition: string;
  totalAmount: number;
  currencySymbol: string;
  transactionId: string;
  screenshotUrl: string | null;
  status: string;
  emailSent: boolean;
  emailError: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemData[];
}

export interface NotificationEmailData {
  id: string;
  email: string;
  label: string;
  isActive: boolean;
  createdAt: string;
}
