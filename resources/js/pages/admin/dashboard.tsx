import LowStockList from "@/components/dashboard/low-stock-list";
import OrdersByStatusChart from "@/components/dashboard/order-by-status-chart";
import OverviewCard from "@/components/dashboard/overview-card";
import TopCustomersList from "@/components/dashboard/top-customers-list";
import TopProductsChart from "@/components/dashboard/top-products-chart";
import AppLayout from "@/layouts/app-layout";
import {
  LowStock,
  OrdersByStatus,
  Overview,
  TopCustomers,
  TopProducts
} from "@/types";
import { Head } from "@inertiajs/react";
import axios, { AxiosResponse } from "axios";
import { useEffect, useState } from "react";

const breadcrumbs = [
  {
    title: "Dashboard",
    href: "/admin/dashboard"
  }
];

export default function Dashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [ordersByStatus, setOrdersByStatus] = useState<OrdersByStatus[]>([]);
  const [topProducts, setTopProducts] = useState<TopProducts[]>([]);
  const [lowStock, setLowStock] = useState<LowStock[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomers[]>([]);

  useEffect(() => {
    axios
      .get<{}, AxiosResponse<Overview>>("/admin/dashboard/overview")
      .then((res) => setOverview(res.data));
    axios
      .get<
        {},
        AxiosResponse<OrdersByStatus[]>
      >("/admin/dashboard/orders-by-status")
      .then((res) => setOrdersByStatus(res.data));
    axios
      .get<{}, AxiosResponse<TopProducts[]>>("/admin/dashboard/top-products")
      .then((res) => setTopProducts(res.data));
    axios
      .get<{}, AxiosResponse<LowStock[]>>("/admin/dashboard/low-stock-products")
      .then((res) => setLowStock(res.data));
    axios
      .get<{}, AxiosResponse<TopCustomers[]>>("/admin/dashboard/top-customers")
      .then((res) => setTopCustomers(res.data));
  }, []);

  if (!overview) return <div className="p-6">Carregando...</div>;

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Dashboard Admin" />
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">Dashboard Admin</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <OverviewCard title="Pedidos" value={overview.totalOrders} />
          <OverviewCard
            title="Receita (R$)"
            value={parseFloat(overview?.totalRevenue).toFixed(2)}
          />
          <OverviewCard
            title="Ticket Médio (R$)"
            value={parseFloat(overview?.averageTicket).toFixed(2)}
          />
          <OverviewCard
            title="Novos Clientes Hoje"
            value={overview.newCustomersToday}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <OrdersByStatusChart data={ordersByStatus} />
          <TopProductsChart data={topProducts} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <LowStockList data={lowStock} />
          <TopCustomersList data={topCustomers} />
        </div>
      </div>
    </AppLayout>
  );
}
