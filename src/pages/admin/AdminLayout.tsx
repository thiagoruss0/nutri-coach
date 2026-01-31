import { Outlet } from 'react-router-dom';
import { AdminSidebar } from '@/components/admin';
import { Dumbbell } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center glow-primary">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-2xl tracking-wide">NutriSuit</span>
          </Link>
          <span className="ml-4 text-sm text-muted-foreground border-l pl-4">
            Painel Administrativo
          </span>
        </div>
      </header>

      {/* Main content */}
      <div className="flex">
        <AdminSidebar />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
