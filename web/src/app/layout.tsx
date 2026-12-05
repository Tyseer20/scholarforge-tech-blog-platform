import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthContext';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'ScholarForge — Global Blogging, Research Papers & Tech Community CMS',
  description:
    'Editorial technical articles, structured research papers with abstracts and BibTeX citations, and peer engineering discussions.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf9f6] text-slate-900">
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-120px)]">{children}</main>
          <footer className="border-t border-slate-200 bg-white py-8">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
              <p className="text-xs font-semibold text-slate-700">
                ScholarForge CMS · Technical Blogs, Research Preprints & Developer Discussions
              </p>
              <div className="flex gap-4 text-xs font-medium text-slate-500">
                <a href="/" className="hover:text-blue-700">Curated Feed</a>
                <a href="/papers" className="hover:text-blue-700">Research Hub</a>
                <a href="/community" className="hover:text-blue-700">Discussions</a>
                <a href="/studio" className="hover:text-blue-700">Write / Publish</a>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
