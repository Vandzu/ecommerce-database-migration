import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/table";
import Modal from "@/components/ui/modal";
import AppLayout from "@/layouts/app-layout";
import { ApiPagination, BreadcrumbItem, Order } from "@/types";
import { Head, Link, router } from "@inertiajs/react";
import { ArrowLeft, ArrowRight, EyeIcon, ImageIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL
} from "../order/index-orders";

type Props = {
  orders: ApiPagination<
    Order & {
      user: {
        created_at: string;
        email: string;
        email_verified_at: string | null;
        id: number;
        is_admin: boolean;
        name: string;
        updated_at: string;
      };
    }
  >;
};

const breadcrumbs: BreadcrumbItem[] = [
  { title: "Pedidos clientes", href: "/orders" }
];

export default function AdminOrders({ orders }: Props) {
  const [updating, setUpdating] = useState<number | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const handleStatusChange = (orderId: number, status: string) => {
    setUpdating(orderId);
    router.put(
      route("admin.orders.updateStatus", orderId),
      { status },
      {
        onFinish: () => setUpdating(null),
        onSuccess: () => toast.success("Status atualizado com sucesso!"),
        onError: () => toast.error("Erro ao atualizar status")
      }
    );
  };

  const selectedOrder = useMemo(() => {
    return orders?.data?.find((order) => order.id === selectedOrderId);
  }, [selectedOrderId]);

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Admin - Pedidos" />
      <div className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Pedidos - Administração</h1>

        <div className="rounded-lg border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#ID</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.data?.map((order) => {
                const total = order.total ?? 0;

                return (
                  <TableRow key={order.id}>
                    <TableCell>{order.id}</TableCell>
                    <TableCell>
                      {order.user.name} ({order.user.email})
                    </TableCell>
                    <TableCell>R$ {parseInt(`${total}`).toFixed(2)}</TableCell>
                    <TableCell>
                      {new Date(order.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <button
                        onClick={() => setSelectedOrderId(order.id ?? null)}
                        className="btn btn-primary btn-sm border rounded px-2"
                      >
                        <EyeIcon />
                      </button>
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        disabled={updating === order.id}
                        className="form-select block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm"
                      >
                        <option value="pending">Pendente</option>
                        <option value="processing_payment">
                          Processando pagamento
                        </option>
                        <option value="paid">Pago</option>
                        <option value="processing_order">
                          Processando pedido
                        </option>
                        <option value="shipped">Enviado</option>
                        <option value="delivered">Entregue</option>
                        <option value="cancelled">Cancelado</option>
                        <option value="refunded">Reembolsado</option>
                        <option value="failed">Falha na entrega</option>
                        <option value="returned">Devolvido</option>
                      </select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {/* Paginação */}
        <div className="mt-4 flex justify-end space-x-2">
          {orders?.links?.map((link, i) => (
            <Link
              key={i}
              href={link.url ?? "#"}
              className={`px-3 py-1 text-sm rounded-md ${
                link.active
                  ? "bg-primary text-white dark:text-black"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {link.label.includes("Previous") ? (
                <ArrowLeft />
              ) : link.label.includes("Next") ? (
                <ArrowRight />
              ) : (
                link.label
              )}
            </Link>
          ))}
        </div>
      </div>
      <Modal
        open={!!selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        title={`Informações do pedido #${selectedOrderId}`}
      >
        <div>
          <div className="mb-2">
            <p className="text-sm">
              <strong>Endereço:</strong> {selectedOrder?.address?.street},{" "}
              {selectedOrder?.address?.number} - {selectedOrder?.address?.city}/
              {selectedOrder?.address?.state}
            </p>
            <p className="text-sm">
              <strong>Pagamento:</strong>{" "}
              {
                PAYMENT_METHOD_LABEL[
                  selectedOrder?.payment_method
                    ?.type as keyof typeof PAYMENT_METHOD_LABEL
                ]
              }
            </p>
          </div>
          <p className="text-sm font-medium mb-1">Itens:</p>
          <ul className="space-y-2">
            {selectedOrder?.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4">
                {item.product.first_image ? (
                  <img
                    src={`/storage/${item.product.first_image.image_url}`}
                    alt={item.product.name}
                    className="w-16 h-16 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                    <ImageIcon />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium">{item.product.name}</p>
                  <p className="text-sm">
                    {item.quantity} x R$
                    {parseFloat(item.unit_price).toFixed(2)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </AppLayout>
  );
}
