import Review from "@/components/review";
import InteractiveReview from "@/components/ui/interactive-review";
import { Label } from "@/components/ui/label";
import Modal from "@/components/ui/modal";
import AppLayout from "@/layouts/app-layout";
import { BreadcrumbItem, Order } from "@/types";
import { Textarea } from "@headlessui/react";
import { Head, useForm } from "@inertiajs/react";
import { ImageIcon, PencilIcon, Stars } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const breadcrumbs: BreadcrumbItem[] = [
  { title: "Meus Pedidos", href: "/orders" }
];

interface Props {
  orders: Order[];
}

export const ORDER_STATUS_LABEL = {
  pending: "Pendente",
  processing: "Processando",
  shipped: "Enviado",
  delivered: "Entregue",
  canceled: "Cancelado"
};

export const PAYMENT_METHOD_LABEL = {
  1: "Cartão de Crédito",
  2: "Boleto",
  3: "PIX"
};

export default function OrdersPage({ orders }: Props) {
  const [selectedOrderItem, setSelectedOrderItem] = useState<number | null>(null);
  const { data, setData, put, post } = useForm({
    rating: 0,
    comment: '',
    orderId: '',
    productId: ''
  });

  const review = useMemo(() => {
    return orders.find(order => order.items.find(item => item.id === selectedOrderItem))?.items.find(item => item.id === selectedOrderItem)?.review;
  }, [selectedOrderItem]);

  const orderId = useMemo(() => {
    return orders.find(order => order.items.find(item => item.id === selectedOrderItem))?.id;
  }, [selectedOrderItem]);

  const productId = useMemo(() => {
    return orders.find(order => order.items.find(item => item.id === selectedOrderItem))?.items.find(item => item.id === selectedOrderItem)?.productId;
  }, [selectedOrderItem]);

  useEffect(() => {
    if (review) {
      setData('rating', review.rating || 0);
      setData('comment', review.comment || '');
    }

    setData('orderId', `${orderId}` || '');
    setData('productId', `${productId}` || '');
  }, [review])

  const modalUpdateReview = useMemo(() => {
    return <Modal title="Atualizar avaliação" open={!!selectedOrderItem} onClose={() => setSelectedOrderItem(null)} buttons={
      <button className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded" onClick={() => review?.id ? put(`/review/${review?.id}`) : post(`/review`)}>
        Atualizar
      </button>
    }>
      <div className="flex flex-col gap-2 w-full">
        <InteractiveReview initialValue={data.rating} onChange={(value) => setData('rating', value)} />
        <div className="grid gap-2 w-full">
          <Label htmlFor="description">Descrição</Label>
          <Textarea
            id="description"
            value={data.comment}
            onChange={(e) => setData("comment", e.target.value)}
            required
            placeholder="Descreva o produto..."
            style={{
              border: "1px solid #e5e7eb",
              padding: "0.5rem",
              borderRadius: "0.50rem"
            }}
            className="shadow-sm"
            rows={5}
          />
        </div>
      </div>
    </Modal>
  }, [selectedOrderItem, data])

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Meus Pedidos" />
      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Meus Pedidos</h1>

        {orders.length === 0 ? (
          <p>Você ainda não possui pedidos.</p>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="border rounded-md p-4 shadow-sm dark:border-[#3E3E3A]"
              >
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <p className="text-sm text-gray-500">
                      Pedido #{order.id} -{" "}
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-lg font-medium">
                      Status:{" "}
                      {
                        ORDER_STATUS_LABEL[
                        order.status as keyof typeof ORDER_STATUS_LABEL
                        ]
                      }
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Total</p>
                    <p className="text-lg font-semibold">
                      R$ {parseFloat(order.total).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="mb-2">
                  <p className="text-sm">
                    <strong>Endereço:</strong> {order.address?.street},{" "}
                    {order.address?.number} - {order.address?.city}/
                    {order.address?.state}
                  </p>
                  <p className="text-sm">
                    <strong>Pagamento:</strong>{" "}
                    {
                      PAYMENT_METHOD_LABEL[
                      order.payment_method
                        ?.type as keyof typeof PAYMENT_METHOD_LABEL
                      ]
                    }
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium mb-1">Itens:</p>
                  <ul className="space-y-2">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-4">
                        {item.product.firstImage ? (
                          <img
                            src={`/storage/${item.product.firstImage.imageUrl}`}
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
                          <p className="text-sm text-gray-500">
                            {item.quantity} x R$
                            {parseFloat(`${item.unitPrice}`).toFixed(2)}
                          </p>
                          {item.review?.rating ? <div className="flex items-center gap-1">
                            <Review rating={item.review.rating} />
                            <button onClick={() => setSelectedOrderItem(item.id)}>
                              <PencilIcon size={20} />
                            </button>
                          </div> : <button onClick={() => setSelectedOrderItem(item.id)} className="flex items-center gap-1">
                            <Stars size={15} />
                            Avaliar
                          </button>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {modalUpdateReview}
    </AppLayout>
  );
}
