export type RoomTheme =
  | "manabie-signal"
  | "manabie-spark"
  | "manabie-groves"
  | "season-spring"
  | "season-summer"
  | "season-autumn"
  | "season-winter"
  | "modern"
  | "cyberpunk"
  | "classic";

export const VALID_ROOM_THEMES: readonly RoomTheme[] = [
  "manabie-signal",
  "manabie-spark",
  "manabie-groves",
  "season-spring",
  "season-summer",
  "season-autumn",
  "season-winter",
  "modern",
  "cyberpunk",
  "classic",
] as const;

export function isValidRoomTheme(value: unknown): value is RoomTheme {
  return (
    typeof value === "string" &&
    (VALID_ROOM_THEMES as readonly string[]).includes(value)
  );
}

export type ExhibitType = "web-link" | "html-file" | "zip-web" | "digital-art";

export interface GalleryRoom {
  code: string;
  title: string;
  teacherName: string;
  description: string;
  theme: RoomTheme;
  submissionsOpen: boolean;
  createdAt: string;
  exhibitCount: number;
  isDemo?: boolean;
}

export interface GalleryRoomRecord extends Omit<GalleryRoom, "exhibitCount"> {
  pinSalt: string;
  pinHash: string;
}

export interface Exhibit {
  id: string;
  roomCode: string;
  title: string;
  studentName: string;
  studentClass: string;
  description: string;
  type: ExhibitType;
  externalUrl?: string;
  entryFile?: string;
  siteFileCount?: number;
  siteFiles?: string[];
  imageUrl?: string;
  thumbnailUrl?: string;
  createdAt: string;
  likes: number;
  commentsCount: number;
}

export interface ExhibitComment {
  id: string;
  exhibitId: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface RoomThemeMeta {
  label: string;
  subtitle: string;
  accentHex: string;
  secondaryHex: string;
  category: "brand" | "season" | "classic";
  seasonBadge?: string;
  isBrandTheme: boolean;
  hasMascots: boolean;
  mascotPreview?: string;
  badgeClass: string;
  lightBadgeClass: string;
}

export const ROOM_THEMES: Record<RoomTheme, RoomThemeMeta> = {
  "manabie-signal": {
    label: "Manabie Learning Signal",
    subtitle:
      "Sảnh thương hiệu Manabie với vòng sóng Beacon Blue, điểm sáng Growth Pulse và dàn Mascot Mana đón khách",
    accentHex: "#227CFF",
    secondaryHex: "#08DEAA",
    category: "brand",
    isBrandTheme: true,
    hasMascots: true,
    mascotPreview: "/brand/mana-wave.png",
    badgeClass: "bg-[#227CFF]/20 text-[#C2F5FF] border-[#227CFF]/45",
    lightBadgeClass: "bg-[#DEFEFF] text-[#0A2777] border-[#227CFF]/30",
  },
  "manabie-spark": {
    label: "Manabie Curiosity Spark",
    subtitle:
      "Studio ánh nắng Morning Glow & Curiosity Spark ấm áp, khung Scholar Blue cùng Mascot Mana sáng tạo",
    accentHex: "#FFE565",
    secondaryHex: "#227CFF",
    category: "brand",
    isBrandTheme: true,
    hasMascots: true,
    mascotPreview: "/brand/mana-cheer.png",
    badgeClass: "bg-[#FFE565]/20 text-[#FFE565] border-[#FFE565]/45",
    lightBadgeClass: "bg-[#FFFAC2] text-[#3E3000] border-[#FFE565]",
  },
  "manabie-groves": {
    label: "Manabie Learning Groves",
    subtitle:
      "Không gian xanh New Dawn & Learning Groves tươi mát, điểm nhấn Growth Pulse cùng Mascot Mana khám phá",
    accentHex: "#08DEAA",
    secondaryHex: "#04422F",
    category: "brand",
    isBrandTheme: true,
    hasMascots: true,
    mascotPreview: "/brand/mana-explore.png",
    badgeClass: "bg-[#08DEAA]/20 text-[#C6F7E8] border-[#08DEAA]/45",
    lightBadgeClass: "bg-[#E6FFF8] text-[#04422F] border-[#08DEAA]/45",
  },
  "season-spring": {
    label: "Xuân: Tết Nguyên Đán",
    subtitle:
      "Không khí Tết Việt rực rỡ với đèn lồng đỏ, hoa mai, hoa đào, cánh hoa rơi và Mana chúc Tết",
    accentHex: "#DC2626",
    secondaryHex: "#FACC15",
    category: "season",
    seasonBadge: "Xuân",
    isBrandTheme: false,
    hasMascots: true,
    mascotPreview: "/brand/mana-cheer.png",
    badgeClass: "bg-red-500/20 text-amber-200 border-red-400/50",
    lightBadgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  "season-summer": {
    label: "Hạ: Mùa Hè & Bãi Biển",
    subtitle:
      "Không gian biển xanh nắng vàng với hàng dừa, ô bãi biển, sàn gỗ ven bờ và Mana du lịch",
    accentHex: "#0EA5E9",
    secondaryHex: "#FACC15",
    category: "season",
    seasonBadge: "Hạ",
    isBrandTheme: false,
    hasMascots: true,
    mascotPreview: "/brand/mana-wave.png",
    badgeClass: "bg-sky-500/20 text-sky-200 border-sky-400/50",
    lightBadgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  "season-autumn": {
    label: "Thu: Phòng Mùa Thu",
    subtitle:
      "Phòng triển lãm thu vàng ấm áp với hàng cây phong đỏ, đèn lồng hổ phách và lá thu bay",
    accentHex: "#EA580C",
    secondaryHex: "#F59E0B",
    category: "season",
    seasonBadge: "Thu",
    isBrandTheme: false,
    hasMascots: true,
    mascotPreview: "/brand/mana-explore.png",
    badgeClass: "bg-orange-500/20 text-amber-200 border-orange-400/50",
    lightBadgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  "season-winter": {
    label: "Đông: Tuyết & Giáng Sinh",
    subtitle:
      "Xứ sở tuyết rơi trắng xóa với cây thông Noel lấp lánh, hộp quà, người tuyết và Mana đón lễ",
    accentHex: "#38BDF8",
    secondaryHex: "#16A34A",
    category: "season",
    seasonBadge: "Đông",
    isBrandTheme: false,
    hasMascots: true,
    mascotPreview: "/brand/mana-happy.png",
    badgeClass: "bg-cyan-500/20 text-sky-100 border-cyan-300/50",
    lightBadgeClass: "bg-sky-50 text-slate-700 border-sky-200",
  },
  modern: {
    label: "Bảo tàng Hiện đại",
    subtitle: "Tường sáng tối giản, sàn gỗ sồi ấm áp, ánh sáng giếng trời",
    accentHex: "#227CFF",
    secondaryHex: "#78787A",
    category: "classic",
    isBrandTheme: false,
    hasMascots: false,
    badgeClass: "bg-[#C2F5FF]/15 text-[#DEFEFF] border-[#C2F5FF]/35",
    lightBadgeClass: "bg-[#F9F9F9] text-[#08143A] border-[#C6C6C6]",
  },
  cyberpunk: {
    label: "Tương lai Neon",
    subtitle: "Không gian công nghệ tối, sàn lưới phản chiếu, viền đèn cyan/xanh",
    accentHex: "#227CFF",
    secondaryHex: "#08DEAA",
    category: "classic",
    isBrandTheme: false,
    hasMascots: false,
    badgeClass: "bg-[#227CFF]/20 text-[#C2F5FF] border-[#227CFF]/40",
    lightBadgeClass: "bg-[#DEFEFF] text-[#0A2777] border-[#C2F5FF]",
  },
  classic: {
    label: "Cổ điển Hoàng gia",
    subtitle: "Tường xanh ngọc trầm sang trọng, khung vàng đồng, sàn gỗ óc chó",
    accentHex: "#FFE565",
    secondaryHex: "#04422F",
    category: "classic",
    isBrandTheme: false,
    hasMascots: false,
    badgeClass: "bg-[#08DEAA]/15 text-[#C6F7E8] border-[#08DEAA]/35",
    lightBadgeClass: "bg-[#E6FFF8] text-[#06231F] border-[#C6F7E8]",
  },
};

export function getRoomThemeMeta(theme: string): RoomThemeMeta {
  return ROOM_THEMES[theme as RoomTheme] ?? ROOM_THEMES["manabie-signal"];
}

export const EXHIBIT_TYPE_META: Record<
  ExhibitType,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeClass: string;
    lightBadgeClass: string;
  }
> = {
  "web-link": {
    label: "Link trang web",
    shortLabel: "WEB LINK",
    color: "#227CFF",
    badgeClass: "bg-[#227CFF]/20 text-[#C2F5FF] border-[#227CFF]/45",
    lightBadgeClass: "bg-[#DEFEFF] text-[#0A2777] border-[#C2F5FF]",
  },
  "html-file": {
    label: "Trang web HTML",
    shortLabel: "HTML5",
    color: "#08DEAA",
    badgeClass: "bg-[#08DEAA]/20 text-[#C6F7E8] border-[#08DEAA]/45",
    lightBadgeClass: "bg-[#E6FFF8] text-[#04422F] border-[#C6F7E8]",
  },
  "zip-web": {
    label: "Dự án Web (ZIP)",
    shortLabel: "ZIP WEB",
    color: "#0A2777",
    badgeClass: "bg-[#C2F5FF]/20 text-[#DEFEFF] border-[#C2F5FF]/40",
    lightBadgeClass: "bg-[#C2F5FF]/50 text-[#0A2777] border-[#227CFF]/30",
  },
  "digital-art": {
    label: "Tranh kỹ thuật số",
    shortLabel: "DIGITAL ART",
    color: "#FFE565",
    badgeClass: "bg-[#FFE565]/20 text-[#FFE565] border-[#FFE565]/45",
    lightBadgeClass: "bg-[#FFFAC2] text-[#3E3000] border-[#FFE565]",
  },
};
