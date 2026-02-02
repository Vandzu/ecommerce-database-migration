import { useCart } from "@/contexts/CartContext";
import { Link } from "@inertiajs/react";
import { ImageIcon, ShoppingCartIcon, X } from "lucide-react";
import { useState } from "react";

export default function CartDrawer() {
  const {
    cartItems,
    addToCart,
    removeFromCart,
    clearCart,
    totalItems,
    totalPrice
  } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);

  const openDrawer = () => {
    setIsOpen(true);
    setTimeout(() => setShowDrawer(true), 10);
  };

  const closeDrawer = () => {
    setShowDrawer(false);
    setTimeout(() => setIsOpen(false), 300);
  };

  return (
    <>
      <div className="flex-1 flex items-center justify-end">
        <button onClick={openDrawer} className="relative cursor-pointer">
          <ShoppingCartIcon />
          {totalItems > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
              {totalItems}
            </span>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end left-auto">
          <div
            className={`
              w-96 h-full bg-white dark:bg-[#161615] shadow-xl p-6
              transform transition-transform duration-300 ease-in-out
              ${showDrawer ? "translate-x-0" : "translate-x-full"}
            `}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Seu Carrinho</h2>
              <button onClick={closeDrawer} className="cursor-pointer">
                <X />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="text-gray-500">Seu carrinho está vazio.</p>
            ) : (
              <>
                <ul className="space-y-4 overflow-y-auto h-[calc(100vh-300px)]">
                  {cartItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-4">
                      {item.imageUrl ? (
                        <img
                          src={`/${item.imageUrl}`}
                          alt={item.name}
                          className="w-16 h-16 rounded object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                          <ImageIcon />
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="text-sm font-medium">{item.name}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-300">
                          R$ {item.price}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            onClick={() => {
                              if (item.quantity > 1) {
                                return addToCart({ ...item }, -1);
                              }

                              removeFromCart(item.id);
                            }}
                            className="px-2 py-1 border rounded disabled:opacity-50 cursor-pointer"
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => addToCart({ ...item }, 1)}
                            className="px-2 py-1 border rounded cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="ml-auto text-red-500 text-xs underline cursor-pointer"
                          >
                            Remover
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 border-t pt-4">
                  <p className="text-sm">
                    Total de Itens: <strong>{totalItems}</strong>
                  </p>
                  <p className="text-lg font-semibold">
                    Total: R$ {totalPrice.toFixed(2)}
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      onClick={clearCart}
                      className="text-sm text-red-500 underline cursor-pointer"
                    >
                      Limpar Carrinho
                    </button>
                    <Link
                      href={route("checkout.addresses")}
                      className="bg-black text-white text-center px-4 py-2 rounded hover:bg-gray-800"
                    >
                      Finalizar Compra
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Backdrop com fade */}
          <div
            onClick={closeDrawer}
            className={`
              flex-1 bg-black transition-opacity duration-300
              ${showDrawer ? "opacity-50" : "opacity-0"}
            `}
          />
        </div>
      )}
    </>
  );
}
