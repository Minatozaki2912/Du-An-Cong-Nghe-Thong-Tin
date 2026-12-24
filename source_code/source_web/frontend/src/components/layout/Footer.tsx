import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} CineMatch · Đồ án gợi ý phim theo ngữ cảnh.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-5">
          <Link to="/about" className="hover:text-foreground">Giới thiệu</Link>
          <Link to="/history" className="hover:text-foreground">Lịch sử xem</Link>
          <Link to="/profile" className="hover:text-foreground">Tài khoản</Link>
        </nav>
      </div>
    </footer>
  );
}
