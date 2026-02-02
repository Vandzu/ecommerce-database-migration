import InputError from "@/components/input-error";
import { Input } from "@/components/ui/input";
import AppLayout from "@/layouts/app-layout";
import { BreadcrumbItem } from "@/types";
import { Head, useForm } from "@inertiajs/react";
import { Label } from "@radix-ui/react-label";
import { useEffect, useState } from "react";

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: "Checkout",
    href: "/"
  },
  {
    title: "Endereço",
    href: "/checkout/address-selection"
  }
];
export interface Address {
  id: number;
  user_id: number;
  zip_code: string;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

interface Props {
  addresses: Address[];
}

export default function AddressSelection({ addresses }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, setData, post, put, processing, reset, errors } = useForm({
    zip_code: "",
    street: "",
    number: "",
    complement: "",
    district: "",
    city: "",
    state: ""
  });

  useEffect(() => {
    if (addresses.length > 0) {
      const defaultAddress = addresses.find((a) => a.is_default);
      if (defaultAddress) {
        setSelectedId(defaultAddress.id);
      } else {
        setSelectedId(addresses[0].id);
      }
    }
  }, [addresses]);

  const handleSelect = () => {
    if (!selectedId) return;
    put(route("checkout.addresses.update", selectedId));
    // router.visit('/checkout/payment');
  };

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    post(route("checkout.addresses.store"), {
      preserveScroll: true,
      onSuccess: () => reset()
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Endereço" />
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">Selecione um Endereço</h1>

        <ul className="space-y-4 mb-6">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="border p-4 rounded flex items-start gap-4"
            >
              <input
                className="mt-1"
                type="radio"
                name="selectedAddress"
                value={address.id}
                onChange={() => {
                  setSelectedId(address.id);
                }}
                checked={selectedId === address.id}
              />
              <div>
                <p>
                  {address.street}, {address.number}{" "}
                  {address.complement && `- ${address.complement}`}
                </p>
                <p>
                  {address.district} - {address.city}/{address.state}
                </p>
                <p>CEP: {address.zip_code}</p>
              </div>
            </li>
          ))}
          <li className="border p-4 rounded flex items-start gap-4">
            <input
              className="mt-1"
              type="radio"
              name="selectedAddress"
              value="new"
              onChange={() => setSelectedId(null)}
            />
            <div>
              <p>Adicionar endereço</p>
            </div>
          </li>
        </ul>

        <button
          onClick={handleSelect}
          className="bg-[#f53003] text-white px-4 py-2 rounded hover:bg-gray-800 w-full disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!selectedId}
        >
          Continuar para Pagamento
        </button>

        <hr className="my-6" />

        {!selectedId && (
          <>
            <h2 className="text-xl font-semibold mb-2">
              Adicionar novo endereço
            </h2>
            <form onSubmit={handleAdd} className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="zip_code">CEP</Label>
                <Input
                  id="zip_code"
                  type="number"
                  step="0.01"
                  value={data.zip_code}
                  onChange={(e) => setData("zip_code", e.target.value)}
                  required
                  placeholder="Digite o CEP"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.zip_code} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="street">Rua</Label>
                <Input
                  id="street"
                  value={data.street}
                  onChange={(e) => setData("street", e.target.value)}
                  required
                  placeholder="Digite o Endereço"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.street} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="number">Número</Label>
                <Input
                  id="number"
                  value={data.number}
                  onChange={(e) => setData("number", e.target.value)}
                  required
                  placeholder="Digite o Número"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.number} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="complement">Complemento</Label>
                <Input
                  id="complement"
                  value={data.complement}
                  onChange={(e) => setData("complement", e.target.value)}
                  placeholder="Digite o Complemento"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.complement} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="district">Bairro</Label>
                <Input
                  id="district"
                  value={data.district}
                  onChange={(e) => setData("district", e.target.value)}
                  required
                  placeholder="Digite o Bairro"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.district} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="city">Cidade</Label>
                <Input
                  id="city"
                  value={data.city}
                  onChange={(e) => setData("city", e.target.value)}
                  required
                  placeholder="Digite a Cidade"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.city} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="state">Estado</Label>
                <Input
                  id="state"
                  value={data.state}
                  onChange={(e) => setData("state", e.target.value)}
                  required
                  placeholder="Digite o Estado"
                  className="shadow-sm"
                />
                <InputError className="mt-2" message={errors.state} />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="bg-black text-white px-4 py-2 rounded col-span-2"
              >
                Adicionar Endereço
              </button>
            </form>
          </>
        )}
      </div>
    </AppLayout>
  );
}
