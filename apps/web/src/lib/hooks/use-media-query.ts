import { useState, useEffect } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    // Garante que o código só rode no client-side
    if (typeof window === 'undefined') {
      return;
    }

    const media = window.matchMedia(query);
    
    // Define o estado inicial
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    const listener = () => {
      setMatches(media.matches);
    };

    // Adiciona o listener para mudanças
    media.addEventListener('change', listener);

    // Limpa o listener ao desmontar o componente
    return () => {
      media.removeEventListener('change', listener);
    };
  }, [matches, query]);

  return matches;
} 