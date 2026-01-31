import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Users, 
  Apple, 
  Settings,
  ChevronLeft,
  Shield,
  Mail
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const menuItems = [
  {
    title: 'Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    title: 'Usuários',
    href: '/admin/users',
    icon: Users,
  },
  {
    title: 'Convites',
    href: '/admin/invites',
    icon: Mail,
  },
  {
    title: 'Alimentos',
    href: '/admin/foods',
    icon: Apple,
  },
];

export function AdminSidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 border-r bg-card min-h-[calc(100vh-4rem)] p-4">
      <div className="flex items-center gap-2 mb-6 px-2">
        <Shield className="h-5 w-5 text-primary" />
        <span className="font-semibold text-lg">Admin Panel</span>
      </div>

      <nav className="space-y-1">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.href || 
            (item.href !== '/admin' && location.pathname.startsWith(item.href));
          
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 pt-4 border-t">
        <Link to="/">
          <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
            <ChevronLeft className="h-4 w-4" />
            Voltar ao App
          </Button>
        </Link>
      </div>
    </aside>
  );
}
