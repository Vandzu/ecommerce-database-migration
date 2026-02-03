import { LucideIcon } from "lucide-react";
import type { Config } from "ziggy-js";

export interface Auth {
  user: User;
}

export interface BreadcrumbItem {
  title: string;
  href: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface NavItem {
  title: string;
  href: string;
  icon?: LucideIcon | null;
  isActive?: boolean;
  hasSubRoutes: boolean;
  isAdminOnly?: boolean;
}

export interface SharedData {
  name: string;
  quote: { message: string; author: string };
  auth: Auth;
  ziggy: Config & { location: string };
  sidebarOpen: boolean;
  cartItems: {
    id: number;
    product_id: number;
    product: {
      id: number;
      name: string;
      description: string;
      price: string;
      first_image: {
        created_at: string;
        id: number;
        image_url: string;
        product_id: number;
        updated_at: string;
      };
    };
    quantity: number;
    user_id: number;
  }[];
  [key: string]: unknown;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

type ToastProps = {
  type: string;
  message: string;
};

export interface Order {
  id: number;
  status: string;
  total: string;
  createdAt: string;
  address: {
    city: string;
    complement: string | null;
    country: string | null;
    createdAt: string;
    district: string;
    id: number;
    isDefault: boolean;
    number: string;
    state: string;
    street: string;
    updatedAt: string;
    user_id: number;
    zipCode: string;
  } | null;
  items: {
    id: number;
    quantity: number;
    unitPrice: string;
    product: {
      active: boolean;
      brandId: number;
      categoryId: number;
      createdAt: string;
      description: string;
      firstImage: {
        imageUrl: string;
      };
      id: number;
      name: string;
      price: string;
      stock: number;
      updatedAt: string;
      productId: number;
      quantity: number;
      unitPrice: string;
    };
    review: {
      comment: string;
      createdAt: string;
      id: number;
      orderItemId: number;
      rating: number;
      updatedAt: number;
    };
  }[];
  payment_method: {
    createdAt: string;
    id: number;
    type: number;
    updatedAt: string;
    userId: number;
  };
}

type ApiPagination<T> = {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  links: {
    url: string;
    label: string;
    active: boolean;
  }[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
};

type Overview = {
  totalOrders: string;
  averageTicket: string;
  totalRevenue: string;
  newCustomersToday: string;
};

type OrdersByStatus = {
  status: string;
  total: string;
};

type TopProducts = {
  id: number;
  name: string;
  total_sold: string;
};

type LowStock = {
  id: number;
  name: string;
  stock: number;
};

type TopCustomers = {
  id: number;
  name: string;
  orders_count: number;
  total_spent: string;
};
