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
  created_at: string;
  address: {
    city: string;
    complement: string | null;
    country: string | null;
    created_at: string;
    district: string;
    id: number;
    is_default: boolean;
    number: string;
    state: string;
    street: string;
    updated_at: string;
    user_id: number;
    zip_code: string;
  } | null;
  items: {
    id: number;
    quantity: number;
    unit_price: string;
    product: {
      active: boolean;
      brand_id: number;
      category_id: number;
      created_at: string;
      description: string;
      first_image: {
        image_url: string;
      };
      id: number;
      name: string;
      price: string;
      stock: number;
      updated_at: string;
      product_id: number;
      quantity: number;
      unit_price: string;
    };
    review: {
      comment: string;
      created_at: string;
      id: number;
      order_item_id: number;
      rating: number;
      updated_at: number;
    };
  }[];
  payment_method: {
    created_at: string;
    id: number;
    type: number;
    updated_at: string;
    user_id: number;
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
