import DynamicIcon from "@/components/dynamic-icon";
import { useCart } from "@/contexts/CartContext";
import AppLayout from "@/layouts/app-layout";
import { SharedData } from "@/types";
import { Head, Link, usePage } from "@inertiajs/react";
import { BookImage, CheckIcon } from "lucide-react";

interface Category {
  id: number;
  name: string;
  sales: number;
  icon: string | null;
}

interface Product {
  id: number;
  name: string;
  price: number;
  image: string | null;
  rating: number;
  totalReviews: number;
  relevance: number;
  category: {
    id: number;
    name: string;
    icon: string;
    description: string;
  };
}

interface HomeProps {
  categories: Category[];
  products: Product[];
}

Home.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default function Home({ categories, products }: HomeProps) {
  const { auth } = usePage<SharedData>().props;
  const { addToCart, cartItems } = useCart();

  return (
    <>
      <Head title="Início" />
      <div className="flex min-h-screen flex-col items-center bg-[#FDFDFC] p-6 lg:justify-start lg:p-8 dark:bg-[#0a0a0a]">
        <header className="mb-6 w-full max-w-[335px] text-sm lg:max-w-4xl">
          <nav className="flex items-center justify-end gap-4">
            {auth.user ? (
              <Link
                href={route("dashboard")}
                className="inline-block rounded-sm border border-[#19140035] px-5 py-1.5 text-sm leading-normal text-[#1b1b18] hover:border-[#1915014a] dark:border-[#3E3E3A] dark:text-[#EDEDEC] dark:hover:border-[#62605b]"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href={route("login")}
                  className="inline-block rounded-sm border border-transparent px-5 py-1.5 text-sm leading-normal text-[#1b1b18] hover:border-[#19140035] dark:text-[#EDEDEC] dark:hover:border-[#3E3E3A]"
                >
                  Entrar
                </Link>
                <Link
                  href={route("register")}
                  className="inline-block rounded-sm border border-[#19140035] px-5 py-1.5 text-sm leading-normal text-[#1b1b18] hover:border-[#1915014a] dark:border-[#3E3E3A] dark:text-[#EDEDEC] dark:hover:border-[#62605b]"
                >
                  Registrar-se
                </Link>
              </>
            )}
          </nav>
        </header>
        <h1 className="mb-8 text-3xl font-bold text-center">
          Bem-vindo à nossa loja!
        </h1>

        <main className="w-full max-w-6xl px-4 py-8 lg:px-0">
          {/* Categories */}
          {categories.length ? (
            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold">
                Categorias em Alta
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className="rounded-lg border border-[#e3e3e0] bg-white shadow-sm dark:border-[#3E3E3A] dark:bg-[#161615]"
                  >
                    {category.icon ?
                      (<div className="w-full bg-gray-200 dark:bg-[#1D1D1B] rounded-t-lg flex items-center justify-center py-2">
                        <DynamicIcon
                          iconName={category.icon}
                          size={50}
                        />
                      </div>) : (
                        <div className="h-40 w-full bg-gray-200 dark:bg-[#1D1D1B] rounded-t-lg" />
                      )}
                    <div className="p-4">
                      <h3 className="text-lg font-medium">{category.name}</h3>
                      <p className="text-sm text-[#706f6c] dark:text-[#A1A09A]">
                        {category.sales} vendas recentes
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            ""
          )}

          {/* Products */}
          <section>
            <h2 className="mb-4 text-2xl font-semibold">Produtos Relevantes</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-lg border border-[#e3e3e0] bg-white shadow-sm dark:border-[#3E3E3A] dark:bg-[#161615] flex flex-col"
                >
                  <Link href={`/products/${product.id}`}>
                    {product.image ? (
                      <img
                        src={`/${product.image}`}
                        alt={product.name}
                        className="h-40 w-full object-cover rounded-t-lg"
                      />
                    ) : (
                      <div className="h-40 w-full bg-gray-200 dark:bg-[#1D1D1B] rounded-t-lg flex items-center justify-center">
                        {product.category.icon ? (
                          <DynamicIcon
                            iconName={product.category.icon}
                            size={50}
                          />
                        ) : (
                          <BookImage size={50} />
                        )}
                      </div>
                    )}
                  </Link>
                  <div className="p-4 flex space-between gap-2 flex-col flex-1">
                    <div className="flex-1">
                      <Link href={`/products/${product.id}`}>
                        <h3 className="text-lg font-medium hover:text-[#f53003] dark:hover:text-[#FF4433] transition-colors">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="text-sm text-[#706f6c] dark:text-[#A1A09A] mb-2">
                        Avaliação: {product?.rating?.toFixed(1) ?? '-'} (
                        {product.totalReviews} avaliações)
                      </p>
                      <p className="text-[#f53003] dark:text-[#FF4433] font-semibold">
                        R$ {product.price}
                      </p>
                    </div>
                    <button
                      className={`mt-3 inline-block w-full rounded-sm border border-[#19140035] px-4 py-2 text-sm font-medium text-[#1b1b18] hover:border-[#1915014a] dark:border-[#3E3E3A] dark:text-[#EDEDEC] dark:hover:border-[#62605b]  ${cartItems.findIndex((item) => item.id === product.id) !== -1 ? "text-white cursor-not-allowed" : "bg-[#f53003] cursor-pointer"}`}
                      onClick={() =>
                        addToCart({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          imageUrl: product.image
                        })
                      }
                      disabled={
                        cartItems.findIndex(
                          (item) => item.id === product.id
                        ) !== -1
                      }
                    >
                      {cartItems.findIndex((item) => item.id === product.id) !==
                        -1 ? (
                        <div className="flex items-center justify-center">
                          <CheckIcon className="mr-2" />
                          Adicionado ao carrinho
                        </div>
                      ) : (
                        "Adicionar ao carrinho"
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
