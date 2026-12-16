import type { Metadata } from "next";
import { Cabin, Work_Sans } from "next/font/google";
import "./globals.css";

const cabin = Cabin({
  variable: "--font-cabin",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Manabie Virtual Gallery 3D | Không gian Triển lãm Học tập 3D",
  description:
    "Không gian triển lãm 3D bằng Three.js theo chuẩn Manabie dành cho giáo viên và học sinh trưng bày trang web (Link, HTML, ZIP) và tranh vẽ kỹ thuật số.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${cabin.variable} ${workSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F9F9F9] text-[#08143A] font-sans selection:bg-[#227CFF]/20 selection:text-[#08143A]">
        {children}
      </body>
    </html>
  );
}
