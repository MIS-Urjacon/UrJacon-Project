import { Geist } from "next/font/google";
import "./globals.css";
import "./dark-mode.css"; // dark theme (html.dark), see docs/PROJECT_GUIDE.md section 6
import Shell from "@/components/Shell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata = {
  title: "Urjacon Process System",
  description: "PM Surya Ghar case lifecycle (dummy)",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Dark mode is applied before the first paint, so a saved dark choice never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('urjacon-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}" }} />
      </head>
      <body className="flex min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
