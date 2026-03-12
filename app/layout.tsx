import type { Metadata } from "next"
// ❌ 기존 에러 나던 줄 삭제 (import { Geist } ... )
// ✅ 방금 터미널로 설치한 전용 Geist 폰트로 교체
import { GeistSans } from "geist/font/sans" 
import "./globals.css"
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "로지스택 - 세무/인사 계산기",
  description: "정확하고 빠른 4대보험, 근로소득세 계산기",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // GeistSans.variable을 통해 Tailwind와 완벽하게 연결됩니다
    <html lang="ko" className={cn("font-sans", GeistSans.variable)}>
      <body className={`${GeistSans.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}