import React from 'react';
import AmbientBackdrop from './AmbientBackdrop';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

interface PublicLayoutProps {
  siteTitle: string;
  children: React.ReactNode;
}

export default function PublicLayout({ siteTitle, children }: PublicLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col text-ink">
      <AmbientBackdrop />
      <SiteHeader siteTitle={siteTitle} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 lg:px-8 lg:py-12">
        {children}
      </main>
      <SiteFooter siteTitle={siteTitle} />
    </div>
  );
}
