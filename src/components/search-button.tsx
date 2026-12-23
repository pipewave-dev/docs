'use client';

import { useSearchContext } from 'fumadocs-ui/contexts/search';

export function SearchButton({ className }: { className?: string }) {
  const { setOpenSearch } = useSearchContext();
  return (
    <button type="button" className={className} onClick={() => setOpenSearch(true)}>
      Search the docs
    </button>
  );
}
