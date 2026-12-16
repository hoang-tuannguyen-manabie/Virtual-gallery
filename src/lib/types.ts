export type RoomTheme = "modern" | "cyberpunk" | "classic";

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

export const ROOM_THEMES: Record<
  RoomTheme,
  {
    label: string;
    subtitle: string;
    accentHex: string;
    badgeClass: string;
    lightBadgeClass: string;
  }
> = {
  modern: {
    label: "Bảo tàng Hiện đại",
    subtitle: "Tường sáng tối giản, sàn gỗ sồi ấm áp, ánh sáng giếng trời",
    accentHex: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    lightBadgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  cyberpunk: {
    label: "Tương lai Neon",
    subtitle: "Không gian công nghệ tối, sàn lưới phản chiếu, viền đèn cyan/tím",
    accentHex: "#22d3ee",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    lightBadgeClass: "bg-[#EEF2FF] text-[#395AD2] border-[#C7D4FF]",
  },
  classic: {
    label: "Cổ điển Hoàng gia",
    subtitle: "Tường xanh ngọc trầm sang trọng, khung mạ vàng, sàn gỗ óc chó",
    accentHex: "#eab308",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    lightBadgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const EXHIBIT_TYPE_META: Record<
  ExhibitType,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeClass: string;
  }
> = {
  "web-link": {
    label: "Link trang web",
    shortLabel: "WEB LINK",
    color: "#38bdf8",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  "html-file": {
    label: "Trang web HTML",
    shortLabel: "HTML5",
    color: "#34d399",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  "zip-web": {
    label: "Dự án Web (ZIP)",
    shortLabel: "ZIP WEB",
    color: "#a78bfa",
    badgeClass: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  "digital-art": {
    label: "Tranh kỹ thuật số",
    shortLabel: "DIGITAL ART",
    color: "#fb7185",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};
