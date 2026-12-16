import type { Metadata } from "next";
import { Be_Vietnam_Pro, Space_Grotesk } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Manabie Virtual Gallery 3D | Phòng Trưng Bày Sản Phẩm Học Viên",
  description:
    "Không gian triển lãm 3D bằng Three.js dành cho giáo viên và học sinh trưng bày trang web (Link, HTML, ZIP) và tranh vẽ kỹ thuật số.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F8FF] text-[#0A0F2C] font-sans selection:bg-[#395AD2]/20 selection:text-[#0A0F2C]">
        {children}
      </body>
    </html>
  );
}
