import AppLayout from "@/layouts/app-layout";
import SvgPixIcon from "@/svg-icons/svg-pix-icon";
import { BreadcrumbItem, ToastProps } from "@/types";
import { Head, router, useForm } from "@inertiajs/react";
import { CopyIcon, CreditCardIcon, FileIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";

type CreditCardPaymentMethod = {
  id: number;
  cardHolderName: string;
  lastFourDigits: string;
  expirationMonth: string;
  expirationYear: string;
  brand?: string;
};

type BankTicket = {
  barcode: string;
  createdAt: string;
  expirationDate: string;
  id: number;
  paymentMethodId: number;
  updatedAt: string;
  url: string;
};

type PixDetails = {
  id: number;
  paymentMethodId: number;
  qrCode: string;
  expirationDatetime: string;
  createdAt: string;
  updatedAt: string;
};

type PageProps = {
  paymentMethods: {
    creditCard: CreditCardPaymentMethod[];
    bankTicket: BankTicket[];
    pix: PixDetails[];
  };
  toast: ToastProps;
};

function sanitizeCardNumber(value: string): string {
  return value.replace(/\D/g, "").slice(0, 16); // máximo 16 dígitos
}

function formatCardNumber(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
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
  }
];

const PAYMENT_METHOD_TEXT = {
  new: "Adicionar novo cartão",
  pix: "Gerar QR Code PIX",
  bankTicket: "Gerar boleto"
};

const paymentMethodsIcons = {
  credit: <CreditCardIcon />,
  bankTicket: <FileIcon />,
  pix: (
    <div>
      <SvgPixIcon />
    </div>
  )
};

const paymentMethodsLabels = {
  credit: "Cartão de crédito",
  bankTicket: "Boleto",
  pix: "PIX"
};

export default function PaymentSelection({
  paymentMethods,
  toast: toastProps
}: PageProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>("new");
  useEffect(() => {
    if (toastProps) {
      if (toastProps.type === "success") {
        toast.success(toastProps.message);
      } else {
        toast.error(toastProps.message);
      }
    } else {
      toast.success("Endereço selecionado com sucesso");
    }
  }, [toastProps]);

  useEffect(() => {
    if (
      paymentMethods?.pix?.length &&
      paymentMethods.pix.some(
        (p) => p.expirationDatetime > new Date().toISOString()
      )
    ) {
      setSelectedMethod("pix");
    } else if (
      paymentMethods?.bankTicket?.length &&
      paymentMethods.bankTicket.some(
        (b) => b.expirationDate > new Date().toISOString()
      )
    ) {
      setSelectedMethod("bankTicket");
    }
  }, [paymentMethods]);

  const validBankTicket = useMemo(() => {
    if (paymentMethods?.bankTicket?.length) {
      const findValidBankTicket = paymentMethods.bankTicket.find(
        (b) => b.expirationDate > new Date().toISOString()
      );
      return findValidBankTicket;
    }
    return null;
  }, [paymentMethods]);

  const validPix = useMemo(() => {
    if (paymentMethods?.pix?.length) {
      const findValidPix = paymentMethods.pix.find(
        (p) => new Date(p.expirationDatetime) > new Date()
      );
      return findValidPix;
    }
    return null;
  }, [paymentMethods]);

  const { data, setData, post, put, processing, errors } = useForm({
    cardHolderName: "",
    cardNumber: "",
    expirationMonth: "",
    expirationYear: "",
    brand: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMethod === "new") {
      post("/payment-methods");
    } else if (selectedMethod == "bankTicket" && !validBankTicket) {
      post("/payment-methods/bank-ticket");
    } else if (selectedMethod == "pix" && !validPix) {
      post("/payment-methods/pix");
    } else {
      put(
        `/payment-methods/${isNaN(parseInt(selectedMethod)) ? (selectedMethod == "pix" ? validPix?.id : validBankTicket?.id) : selectedMethod}`
      );
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Endereço" />
      <div className="flex gap-2">
        <div className="max-w-xl mx-auto p-4 space-y-6">
          <h2 className="text-2xl font-bold">Escolha um método de pagamento</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Cartões salvos */}
            {paymentMethods?.creditCard?.length > 0 && (
              <div className="space-y-3">
                {paymentMethods.creditCard.map((creditCard) => (
                  <label
                    key={creditCard.id}
                    className="flex items-center space-x-3 border p-3 rounded cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={creditCard.id}
                      checked={selectedMethod === String(creditCard.id)}
                      onChange={() => setSelectedMethod(String(creditCard.id))}
                    />
                    <span>
                      {creditCard.brand?.toUpperCase() || "Cartão"} ****{" "}
                      {creditCard.lastFourDigits} — vence{" "}
                      {creditCard.expirationMonth}/{creditCard.expirationYear}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <ul className="space-y-4 mb-6">
              {["pix", "bankTicket"].map((option) => (
                <li
                  key={option}
                  className="border p-4 rounded flex items-start gap-4"
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={option}
                    checked={selectedMethod === option}
                    onChange={() => {
                      setSelectedMethod(option);
                    }}
                  />
                  <div className="flex gap-2">
                    {
                      paymentMethodsIcons[
                        option as "credit" | "bankTicket" | "pix"
                      ]
                    }
                    <span>
                      {
                        paymentMethodsLabels[
                          option as "credit" | "bankTicket" | "pix"
                        ]
                      }
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <label className="flex items-center space-x-3 border p-3 rounded cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value="new"
                checked={selectedMethod === "new"}
                onChange={() => setSelectedMethod("new")}
              />
              <span>Adicionar novo cartão</span>
            </label>

            {/* Campos do novo cartão */}
            {selectedMethod === "new" && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="col-span-2">
                  <label className="block text-sm font-medium">
                    Nome no cartão
                  </label>
                  <input
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={data.cardHolderName}
                    onChange={(e) =>
                      setData("cardHolderName", e.target.value)
                    }
                  />
                  {errors.cardHolderName && (
                    <p className="text-red-500 text-sm">
                      {errors.cardHolderName}
                    </p>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium">
                    Número do cartão
                  </label>
                  <input
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={formatCardNumber(data.cardNumber)}
                    onChange={(e) =>
                      setData("cardNumber", sanitizeCardNumber(e.target.value))
                    }
                    maxLength={19}
                  />
                  {errors.cardNumber && (
                    <p className="text-red-500 text-sm">{errors.cardNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium">
                    Mês de expiração
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="w-full border rounded px-3 py-2"
                    placeholder="MM"
                    value={data.expirationMonth}
                    onChange={(e) => {
                      const onlyNumbers = e.target.value.replace(/\D/g, "");
                      if (onlyNumbers.length <= 2) {
                        setData("expirationMonth", onlyNumbers);
                      }
                    }}
                    maxLength={2}
                  />
                  {errors.expirationMonth && (
                    <p className="text-red-500 text-sm">
                      {errors.expirationMonth}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium">
                    Ano de expiração
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="w-full border rounded px-3 py-2"
                    placeholder="AAAA"
                    value={data.expirationYear}
                    onChange={(e) => {
                      const onlyNumbers = e.target.value.replace(/\D/g, "");
                      if (onlyNumbers.length <= 4) {
                        setData("expirationYear", onlyNumbers);
                      }
                    }}
                    maxLength={4}
                  />
                  {errors.expirationYear && (
                    <p className="text-red-500 text-sm">
                      {errors.expirationYear}
                    </p>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium">
                    Bandeira (opcional)
                  </label>
                  <input
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={data.brand}
                    onChange={(e) => setData("brand", e.target.value)}
                  />
                  {errors.brand && (
                    <p className="text-red-500 text-sm">{errors.brand}</p>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
            >
              {selectedMethod == "new" ||
              (selectedMethod == "pix" && !validPix) ||
              (selectedMethod == "bankTicket" && !validBankTicket)
                ? PAYMENT_METHOD_TEXT[
                    selectedMethod as "new" | "pix" | "bankTicket"
                  ]
                : "Continuar com o método selecionado"}
            </button>
          </form>
        </div>
        {((validPix && selectedMethod == "pix") ||
          (validBankTicket && selectedMethod == "bankTicket")) && (
          <div className="max-w-xl mr-auto p-4 space-y-6">
            <h2 className="text-2xl font-semibold">Detalhes do pagamento</h2>
            {selectedMethod == "bankTicket" && validBankTicket?.id && (
              <div className="space-y-3 border p-3 rounded">
                <label className="flex flex-col items-start space-x-3 gap-1">
                  <span>Número do boleto</span>
                  <input
                    name="bankTicketBarCode"
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={validBankTicket.barcode}
                    readOnly
                  />
                </label>

                <label className="flex flex-col items-start space-x-3 gap-1">
                  <span>Data de vencimento</span>
                  <input
                    name="bankTicketExpirationDate"
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={new Date(
                      validBankTicket.expirationDate
                    ).toLocaleDateString("pt-BR")}
                    readOnly
                  />
                </label>
              </div>
            )}
            {selectedMethod == "pix" && validPix?.id && (
              <div className="space-y-3 border p-3 rounded">
                <label className="flex flex-col items-start space-x-3 gap-1">
                  <span>Chave PIX</span>
                  <div className="flex gap-1">
                    <input
                      name="pixKey"
                      type="text"
                      className="w-full border rounded px-3 py-2"
                      value={validPix.qrCode}
                      readOnly
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(validPix.qrCode);
                        toast.success("Chave PIX copiada com sucesso!");
                      }}
                      className="bg-blue-600 text-white p-2 rounded"
                    >
                      <CopyIcon />
                    </button>
                  </div>
                </label>
                <QRCode
                  size={256}
                  style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                  value={validPix.qrCode}
                  viewBox={`0 0 256 256`}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
