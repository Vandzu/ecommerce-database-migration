import { useCart } from "@/contexts/CartContext";
import AppLayout from "@/layouts/app-layout";
import { BreadcrumbItem } from "@/types";
import { Head, router } from "@inertiajs/react";
import { ImageIcon } from "lucide-react";
import { useState } from "react";
import QRCode from "react-qr-code";

export interface Address {
  id: string;
  userId: number;
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface PaymentMethod {
  id: string;
  type: number; // 1 = cartão, 2 = pix, 3 = boleto
  creditCard?: {
    lastFourDigits: string;
    brand: string;
  };
  pix?: {
    qrCode: string;
    expirationDatetime: string;
  };
  bankTicket?: {
    barcode: string;
    url: string;
    expirationDate: string;
  };
}

interface Props {
  address: Address;
  paymentMethod: PaymentMethod;
}

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: "Checkout",
    href: "/"
  },
  {
    title: "Endereço",
    href: "/checkout/addresses"
  },
  {
    title: "Pagamento",
    href: "/checkout/payment"
  },
  {
    title: "Resumo do Pedido",
    href: "/checkout/order-summary"
  }
];

OrderSummary.layout = (page: React.ReactNode) => (
  <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);

export default function OrderSummary({ address, paymentMethod }: Props) {
  const { cartItems, totalItems, totalPrice, clearCart } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    setIsSubmitting(true);

    router.post(
      "/checkout/order",
      {
        address_id: address.id,
        payment_method_id: paymentMethod.id
      },
      {
        onSuccess: () => {
          clearCart();
          router.visit("/orders");
        },
        onFinish: () => setIsSubmitting(false)
      }
    );
  };

  const renderPaymentInfo = () => {
    switch (paymentMethod?.type) {
      case 1:
        return (
          <div>
            <p>
              <strong>Cartão:</strong>{" "}
              {paymentMethod?.creditCard?.brand} ****{" "}
              {paymentMethod?.creditCard?.lastFourDigits}
            </p>
          </div>
        );
      case 2:
        return (
          <div>
            <p>
              <strong>PIX:</strong> QR Code gerado
              <QRCode
                  size={256}
                  style={{ height: "auto", maxWidth: "50%", width: "50%" }}
                  value={paymentMethod?.pix?.qrCode ?? ''}
                  viewBox={`0 0 256 256`}
                />
            </p>
          </div>
        );
      case 3:
        return (
          <div>
            <p>
              <strong>Boleto:</strong>{" "}
              {paymentMethod?.bankTicket?.barcode}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Head title="Resumo do Pedido" />
      <div className="grid grid-cols-2 gap-4 p-6">
        <h1 className="text-2xl font-bold mb-6 col-span-2">Resumo do Pedido</h1>

        {/* Produtos */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Produtos</h2>
          <ul className="divide-y border rounded">
            {cartItems.map((item) => (
              <li key={item.id} className="flex gap-4 p-4">
                {item.imageUrl ? (
                  <img
                    src={`/${item.imageUrl}`}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                    <ImageIcon />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p>Quantidade: {item.quantity}</p>
                  <p className="text-sm text-gray-500">
                    R$ {(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="text-right mt-2">
            <p className="font-medium">Total de Itens: {totalItems}</p>
            <p className="text-lg font-semibold">
              Total: R$ {totalPrice.toFixed(2)}
            </p>
          </div>
        </section>

        {/* Endereço */}
        <section>
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Endereço de Entrega</h2>
            <div className="border rounded p-4">
              <p>
                {address?.street}, {address?.number}{" "}
                {address?.complement && `- ${address?.complement}`}
              </p>
              <p>
                {address?.district} - {address?.city}/{address?.state}
              </p>
              <p>CEP: {address?.zipCode}</p>
            </div>
          </div>
          <div>
            {/* Pagamento */}
            <h2 className="text-xl font-semibold mb-4">Método de Pagamento</h2>
            <div className="border rounded p-4">{renderPaymentInfo()}</div>
          </div>
        </section>

        {/* Finalizar */}
        <div className="flex justify-end col-span-2">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-[#f53003] text-white px-6 py-2 rounded hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting ? "Finalizando..." : "Finalizar Pedido"}
          </button>
        </div>
      </div>
    </>
  );
}
