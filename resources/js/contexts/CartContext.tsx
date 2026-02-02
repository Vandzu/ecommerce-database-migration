import { api } from "@/lib/api";
import { SharedData } from "@/types";
import { usePage } from "@inertiajs/react";
import { createContext, useContext, useEffect, useState } from "react";

export type CartItem = {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
};

type CartContextType = {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeFromCart: (id: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartItemsFetched, setCartItemsFetched] = useState(false);
  const { auth, cartItems: cartItemsFromProps } = usePage<SharedData>().props;
  const isAuthenticated = !!auth?.user;

  useEffect(() => {
    const stored = localStorage.getItem("cart");
    const storedItems = stored ? JSON.parse(stored) : [];

    if (isAuthenticated) {
      const dbItems = cartItemsFromProps.map((i) => ({
        id: i.product_id,
        name: i.product.name,
        price: i.product.price,
        imageUrl: i.product?.first_image?.image_url
          ? `storage/${i.product.first_image.image_url}`
          : null,
        quantity: i.quantity
      }));

      const mergedMap = new Map();

      for (const item of dbItems) {
        mergedMap.set(item.id, { ...item });
      }

      for (const item of storedItems) {
        if (mergedMap.has(item.id)) {
          mergedMap.get(item.id).quantity += item.quantity;
        } else {
          mergedMap.set(item.id, { ...item });
        }
      }

      const mergedItems = Array.from(mergedMap.values());

      setCartItems(mergedItems);
      localStorage.removeItem("cart");
    } else if (storedItems.length > 0) {
      setCartItems(storedItems);
    }
    setCartItemsFetched(true);
  }, []);

  useEffect(() => {
    if (cartItemsFetched) {
      if (isAuthenticated) {
        syncCartToServer(cartItems);
      } else {
        localStorage.setItem("cart", JSON.stringify(cartItems));
      }
    }
  }, [cartItems]);

  const addToCart = (item: Omit<CartItem, "quantity">, quantity = 1) => {
    setCartItems((prev) => {
      const updated = [...prev];
      const existing = updated.find((i) => i.id === item.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        updated.push({ ...item, quantity });
      }

      return updated;
    });
  };

  const syncCartToServer = (cartItems: CartItem[]) => {
    api.post("/api/cart", {
      items: cartItems.map((item) => ({
        product_id: item.id,
        quantity: item.quantity
      }))
    });
  };

  const removeFromCart = (id: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => setCartItems([]);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        clearCart,
        totalItems,
        totalPrice
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
