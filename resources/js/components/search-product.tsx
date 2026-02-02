import { api } from "@/lib/api";
import { router } from "@inertiajs/react";
import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "./ui/input";

export default function SearchProduct() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    {
      id: number;
      name: string;
    }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }

    const timeoutId = setTimeout(() => {
      setIsLoading(true);

      api
        .get<
          {
            id: number;
            name: string;
          }[]
        >(`/products/search?q=${encodeURIComponent(query)}`)
        .then((data) => {
          setResults(data.data);
        })
        .catch(() => {
          setResults([]);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [query]);

  return (
    <div className="relative">
      <div className="flex items-center border rounded px-3">
        <SearchIcon className="w-5 h-5 text-gray-500 mr-2" />
        <Input
          type="text"
          className="border-none flex-1 focus-visible:none focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder="Pesquise um produto..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {results.length > 0 && (
        <ul className="absolute z-10 bg-white dark:bg-gray-800 border rounded w-full mt-1 max-h-60 overflow-auto shadow-lg">
          {results.map((product) => (
            <li
              key={product.id}
              className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
              onClick={() => {
                setQuery("");
                setResults([]);
                router.visit(`/products/${product.id}`);
              }}
            >
              {product.name}
            </li>
          ))}
        </ul>
      )}

      {isLoading && (
        <div className="absolute z-10 bg-white dark:bg-gray-800 border rounded w-full mt-1 p-2 text-sm text-gray-500 dark:text-gray-400">
          Carregando...
        </div>
      )}
    </div>
  );
}
