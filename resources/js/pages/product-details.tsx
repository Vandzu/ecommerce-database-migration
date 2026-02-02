import DynamicIcon from "@/components/dynamic-icon";
import { useCart } from "@/contexts/CartContext";
import AppLayout from "@/layouts/app-layout";
import { Head, Link } from "@inertiajs/react";
import { BookImage, CheckIcon, ShoppingCart, Star } from "lucide-react";
import { useState } from "react";

interface ProductImage {
    id: number;
    image_url: string;
}

interface Category {
    id: number;
    name: string;
    icon: string;
    description: string;
}

interface Brand {
    id: number;
    name: string;
}

interface Review {
    id: number;
    rating: number;
    comment: string;
    created_at: string;
    user_name: string;
}

interface Product {
    id: number;
    name: string;
    description: string;
    price: number;
    stock: number;
    active: boolean;
    images: ProductImage[];
    category: Category;
    brand: Brand;
}

interface ProductDetailsProps {
    product: Product;
    reviews: Review[];
}

ProductDetails.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default function ProductDetails({ product, reviews }: ProductDetailsProps) {
    const { addToCart, cartItems } = useCart();
    const [selectedImage, setSelectedImage] = useState(
        product.images[0]?.image_url || null
    );
    const [quantity, setQuantity] = useState(1);

    const isInCart = cartItems.findIndex((item) => item.id === product.id) !== -1;
    const averageRating =
        reviews.length > 0
            ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
            : 0;

    const handleAddToCart = () => {
        addToCart(
            {
                id: product.id,
                name: product.name,
                price: product.price,
                imageUrl: product.images[0]?.image_url
                    ? `storage/${product.images[0].image_url}`
                    : null
            },
            quantity
        );
    };

    return (
        <>
            <Head title={product.name} />
            <div className="min-h-screen bg-[#FDFDFC] dark:bg-[#0a0a0a]">
                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                    {/* Breadcrumb */}
                    <nav className="mb-6 text-sm">
                        <ol className="flex items-center space-x-2">
                            <li>
                                <Link
                                    href="/"
                                    className="text-[#706f6c] hover:text-[#1b1b18] dark:text-[#A1A09A] dark:hover:text-[#EDEDEC]"
                                >
                                    Início
                                </Link>
                            </li>
                            <li className="text-[#706f6c] dark:text-[#A1A09A]">/</li>
                            <li>
                                <span className="text-[#1b1b18] dark:text-[#EDEDEC]">
                                    {product.category?.name || "Produtos"}
                                </span>
                            </li>
                        </ol>
                    </nav>

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                        {/* Product Images */}
                        <div className="space-y-4">
                            <div className="aspect-square w-full overflow-hidden rounded-lg border border-[#e3e3e0] bg-white dark:border-[#3E3E3A] dark:bg-[#161615]">
                                {selectedImage ? (
                                    <img
                                        src={`/storage/${selectedImage}`}
                                        alt={product.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gray-200 dark:bg-[#1D1D1B]">
                                        {product.category?.icon ? (
                                            <DynamicIcon iconName={product.category.icon} size={100} />
                                        ) : (
                                            <BookImage size={100} />
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Thumbnail Images */}
                            {product.images.length > 1 && (
                                <div className="grid grid-cols-4 gap-4">
                                    {product.images.map((image) => (
                                        <button
                                            key={image.id}
                                            onClick={() => setSelectedImage(image.image_url)}
                                            className={`aspect-square overflow-hidden rounded-lg border-2 ${selectedImage === image.image_url
                                                ? "border-[#f53003] dark:border-[#FF4433]"
                                                : "border-[#e3e3e0] dark:border-[#3E3E3A]"
                                                }`}
                                        >
                                            <img
                                                src={`/storage/${image.image_url}`}
                                                alt={`${product.name} - imagem ${image.id}`}
                                                className="h-full w-full object-cover"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Product Info */}
                        <div className="space-y-6">
                            <div>
                                <h1 className="text-3xl font-bold text-[#1b1b18] dark:text-[#EDEDEC]">
                                    {product.name}
                                </h1>
                                {product.brand && (
                                    <p className="mt-2 text-sm text-[#706f6c] dark:text-[#A1A09A]">
                                        Marca: {product.brand.name}
                                    </p>
                                )}
                            </div>

                            {/* Rating */}
                            <div className="flex items-center space-x-2">
                                <div className="flex items-center">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            size={20}
                                            className={
                                                i < Math.round(averageRating)
                                                    ? "fill-yellow-400 text-yellow-400"
                                                    : "text-gray-300 dark:text-gray-600"
                                            }
                                        />
                                    ))}
                                </div>
                                <span className="text-sm text-[#706f6c] dark:text-[#A1A09A]">
                                    {averageRating?.toFixed(1)} ({reviews.length}{" "}
                                    {reviews.length === 1 ? "avaliação" : "avaliações"})
                                </span>
                            </div>

                            {/* Price */}
                            <div className="border-y border-[#e3e3e0] py-6 dark:border-[#3E3E3A]">
                                <p className="text-4xl font-bold text-[#f53003] dark:text-[#FF4433]">
                                    R$ {parseFloat(`${product.price}`)?.toFixed(2)}
                                </p>
                                <p className="mt-2 text-sm text-[#706f6c] dark:text-[#A1A09A]">
                                    {product.stock > 0
                                        ? `${product.stock} unidades em estoque`
                                        : "Fora de estoque"}
                                </p>
                            </div>

                            {/* Description */}
                            <div>
                                <h2 className="mb-2 text-lg font-semibold text-[#1b1b18] dark:text-[#EDEDEC]">
                                    Descrição
                                </h2>
                                <p className="text-[#706f6c] dark:text-[#A1A09A]">
                                    {product.description}
                                </p>
                            </div>

                            {/* Add to Cart */}
                            {product.stock > 0 && (
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-4">
                                        <label
                                            htmlFor="quantity"
                                            className="text-sm font-medium text-[#1b1b18] dark:text-[#EDEDEC]"
                                        >
                                            Quantidade:
                                        </label>
                                        <input
                                            type="number"
                                            id="quantity"
                                            min="1"
                                            max={product.stock}
                                            value={quantity}
                                            onChange={(e) =>
                                                setQuantity(Math.max(1, Math.min(product.stock, parseInt(e.target.value) || 1)))
                                            }
                                            className="w-20 rounded-md border border-[#e3e3e0] bg-white px-3 py-2 text-center dark:border-[#3E3E3A] dark:bg-[#161615] dark:text-[#EDEDEC]"
                                        />
                                    </div>

                                    <button
                                        onClick={handleAddToCart}
                                        disabled={isInCart}
                                        className={`flex w-full items-center justify-center rounded-md px-6 py-3 text-lg font-semibold transition-colors ${isInCart
                                            ? "cursor-not-allowed border border-[#19140035] bg-gray-200 text-[#706f6c] dark:border-[#3E3E3A] dark:bg-[#1D1D1B] dark:text-[#A1A09A]"
                                            : "bg-[#f53003] text-white hover:bg-[#d42a02] dark:bg-[#FF4433] dark:hover:bg-[#E63322]"
                                            }`}
                                    >
                                        {isInCart ? (
                                            <>
                                                <CheckIcon className="mr-2" size={24} />
                                                Adicionado ao carrinho
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingCart className="mr-2" size={24} />
                                                Adicionar ao carrinho
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Reviews Section */}
                    {reviews.length > 0 && (
                        <div className="mt-12">
                            <h2 className="mb-6 text-2xl font-bold text-[#1b1b18] dark:text-[#EDEDEC]">
                                Avaliações dos Clientes
                            </h2>
                            <div className="space-y-6">
                                {reviews.map((review) => (
                                    <div
                                        key={review.id}
                                        className="rounded-lg border border-[#e3e3e0] bg-white p-6 dark:border-[#3E3E3A] dark:bg-[#161615]"
                                    >
                                        <div className="mb-3 flex items-center justify-between">
                                            <div>
                                                <p className="font-semibold text-[#1b1b18] dark:text-[#EDEDEC]">
                                                    {review.user_name}
                                                </p>
                                                <p className="text-sm text-[#706f6c] dark:text-[#A1A09A]">
                                                    {new Date(review.created_at).toLocaleDateString("pt-BR", {
                                                        year: "numeric",
                                                        month: "long",
                                                        day: "numeric"
                                                    })}
                                                </p>
                                            </div>
                                            <div className="flex items-center">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        size={16}
                                                        className={
                                                            i < review.rating
                                                                ? "fill-yellow-400 text-yellow-400"
                                                                : "text-gray-300 dark:text-gray-600"
                                                        }
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <p className="text-[#706f6c] dark:text-[#A1A09A]">
                                            {review.comment}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
