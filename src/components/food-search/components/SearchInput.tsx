import { Search, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface SearchInputProps {
  query: string;
  onQueryChange: (query: string) => void;
  loading: boolean;
}

export function SearchInput({ query, onQueryChange, loading }: SearchInputProps) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder="Procurar por alimento"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        className="pl-10"
        autoFocus
      />
      {loading && (
        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}
