import { Textarea, Transition } from "@headlessui/react";
import { Head, useForm, usePage } from "@inertiajs/react";
import { FormEventHandler, useEffect, useState } from "react";

import HeadingSmall from "@/components/heading-small";
import InputError from "@/components/input-error";
import { Button } from "@/components/ui/button";
import ImageUploader from "@/components/ui/image-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ProductsLayout from "@/layouts/admin/products/layout";
import AppLayout from "@/layouts/app-layout";
import { type BreadcrumbItem, type SharedData } from "@/types";

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: "Produtos",
    href: "/admin/products"
  },
  {
    title: "Criar",
    href: "/admin/products/create"
  }
];

type ProductForm = {
  name: string;
  description: string;
  price: string;
  stock: number | null;
  category_id: number;
  brand_id: number;
  active: "1" | "0";
};

export default function CreateProduct() {
  const [productImages, setProductImages] = useState<
    { id: number; image_url: string }[]
  >([]);
  const { categories, brands, product } = usePage<
    SharedData & {
      categories: { id: number; name: string }[];
      brands: { id: number; name: string }[];
      product?: ProductForm & {
        id: number;
        images: { id: number; image_url: string }[];
      };
    }
  >().props;

  const { data, setData, post, processing, errors, recentlySuccessful } =
    useForm<
      ProductForm & {
        images?: File[] | null;
        images_ids?: number[];
        _method?: string;
      }
    >({
      name: "",
      description: "",
      price: "",
      stock: null,
      category_id: categories?.[0]?.id || 0,
      brand_id: brands?.[0]?.id || 0,
      active: "1",
      images: [],
      images_ids: [],
      _method: ""
    });

  useEffect(() => {
    if (product) {
      setData("name", product.name);
      setData("description", product.description);
      setData("price", product.price);
      setData("stock", product.stock);
      setData("category_id", product.category_id);
      setData("brand_id", product.brand_id);
      setData("active", product.active ? "1" : "0");
      setData(
        "images_ids",
        product.images.map((image) => image.id)
      );
      setData("_method", "PUT");
      setProductImages(product.images);
    }
  }, []);

  useEffect(() => {
    setProductImages(
      product?.images.filter((image) => data.images_ids?.includes(image.id)) ||
        []
    );
  }, [data.images_ids]);

  const submit: FormEventHandler = (e) => {
    e.preventDefault();

    if (product) {
      post(`/admin/products/${product.id}`, {
        forceFormData: true
      });
      return;
    }

    post("/admin/products", {
      forceFormData: true
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Create Product" />

      <ProductsLayout>
        <div className="space-y-6 lg:w-3/5">
          <HeadingSmall
            title={product ? "Editar produto" : "Novo produto"}
            description={
              product ? "Edite os dados do produto" : "Crie um novo produto"
            }
          />

          <form onSubmit={submit} className="space-y-6">
            {/* Nome */}
            <div className="grid gap-2">
              <Label htmlFor="name">Nome do produto</Label>
              <Input
                id="name"
                value={data.name}
                onChange={(e) => setData("name", e.target.value)}
                required
                placeholder="Nome do produto"
                className="shadow-sm"
                maxLength={150}
              />
              <InputError className="mt-2" message={errors.name} />
            </div>

            {/* Descrição */}
            <div className="grid gap-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={data.description}
                onChange={(e) => setData("description", e.target.value)}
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
              <InputError className="mt-2" message={errors.description} />
            </div>

            {/* Preço */}
            <div className="grid gap-2">
              <Label htmlFor="price">Preço</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={data.price}
                onChange={(e) => setData("price", e.target.value)}
                required
                placeholder="0.00"
                className="shadow-sm"
              />
              <InputError className="mt-2" message={errors.price} />
            </div>

            {/* Estoque */}
            <div className="grid gap-2">
              <Label htmlFor="stock">Quantidade em estoque</Label>
              <Input
                id="stock"
                type="number"
                min={0}
                step={1}
                value={data.stock ?? ""}
                onChange={(e) =>
                  setData(
                    "stock",
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                required
                className="shadow-sm"
              />
              <InputError className="mt-2" message={errors.stock} />
            </div>

            {/* Categoria */}
            <div className="grid gap-2">
              <Label htmlFor="category_id">Categoria</Label>
              <select
                id="category_id"
                value={data.category_id}
                onChange={(e) => setData("category_id", Number(e.target.value))}
                className="form-select block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm"
              >
                {categories?.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <InputError className="mt-2" message={errors.category_id} />
            </div>

            {/* Marca */}
            <div className="grid gap-2">
              <Label htmlFor="brand">Brand</Label>
              <select
                id="brand"
                value={data.brand_id}
                onChange={(e) => setData("brand_id", Number(e.target.value))}
                className="form-select block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm"
              >
                {brands?.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
              <InputError className="mt-2" message={errors.brand_id} />
            </div>

            {/* Status */}
            <div className="grid gap-2">
              <Label htmlFor="active">Status</Label>
              <select
                id="active"
                value={data.active}
                onChange={(e) => setData("active", e.target.value as "1" | "0")}
                className="form-select block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm"
              >
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              </select>
              <InputError className="mt-2" message={errors.active} />
            </div>

            <div className="grid gap-2">
              <Label>Imagens do produto</Label>
              <ImageUploader
                onChange={(files, storedImageIds) => {
                  setData("images", files);
                  setData(
                    "images_ids",
                    storedImageIds.map((id) => Number(id))
                  );
                }}
                initialImages={productImages?.map((image) => ({
                  id: image.id.toString(),
                  imageUrl: image.image_url
                }))}
              />
              <InputError className="mt-2" message={errors.images} />
            </div>

            <div className="flex items-center gap-4">
              <Button
                disabled={processing}
                type="submit"
                className="cursor-pointer"
              >
                Salvar
              </Button>

              <Transition
                show={recentlySuccessful}
                enter="transition ease-in-out"
                enterFrom="opacity-0"
                leave="transition ease-in-out"
                leaveTo="opacity-0"
              >
                <p className="text-sm text-neutral-600">
                  Produto salvo com sucesso.
                </p>
              </Transition>
            </div>
          </form>
        </div>
      </ProductsLayout>
    </AppLayout>
  );
}
