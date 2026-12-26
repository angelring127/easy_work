import { defaultLocale } from "@/lib/i18n";

export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
