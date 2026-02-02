import { Head, Link, router, useForm } from "@inertiajs/react";

import HeadingSmall from "@/components/heading-small";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/table";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import ProductsLayout from "@/layouts/admin/products/layout";
import AppLayout from "@/layouts/app-layout";
import { ToastProps, type BreadcrumbItem } from "@/types";
import { Dialog } from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  ArrowRight,
  PencilLine,
  SearchIcon,
  Trash
} from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: "Produtos",
    href: "/products"
  }
];

type Product = {
  id: number;
  name: string;
  price: string;
  stock: number;
  category: { name: string };
  active: boolean;
};

type Props = {
  products: {
    data: Product[];
    links: { url: string | null; label: string; active: boolean }[];
  };
  toast?: ToastProps;
  search: string;
};

export default function IndexProducts({
  products,
  search,
  toast: toastProps
}: Props) {
  useEffect(() => {
    if (toastProps) {
      if (toastProps.type === "success") {
        toast.success(toastProps.message);
      } else {
        toast.error(toastProps.message);
      }
    }
  }, [toastProps]);

  const { data, setData, get } = useForm<{
    search: string;
  }>({
    search: search ?? ""
  });

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Lista de Produtos" />

      <ProductsLayout>
        <div className="lg:w-4/5">
          <div className="flex items-center justify-between mb-6">
            <HeadingSmall
              title="Produtos"
              description="Visualize, edite e gerencie os produtos cadastrados"
            />
            <Link href="/admin/products/create">
              <Button>Criar novo</Button>
            </Link>
          </div>

          <div className="flex gap-1 mb-2">
            <div className="flex items-center border rounded px-3">
              <SearchIcon className="w-5 h-5 text-gray-500 mr-2" />
              <Input
                type="text"
                className="border-none flex-1 focus-visible:none focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="Pesquise um produto..."
                name="search"
                value={data.search}
                onChange={(e) => setData("search", e.target.value)}
              />
            </div>
            <button
              className="flex items-center gap-1 border rounded px-3"
              onClick={() => get(`/admin/products?search=${data.search}`)}
            >
              Pesquisar
            </button>
          </div>
          <div className="rounded-lg border shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Preço</TableHead>
                  <TableHead>Estoque</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.data.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>R$ {Number(product.price).toFixed(2)}</TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell>{product.category?.name}</TableCell>
                    <TableCell>
                      {product.active ? (
                        <span className="text-green-600 font-semibold">
                          Ativo
                        </span>
                      ) : (
                        <span className="text-red-600 font-semibold">
                          Inativo
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <div className="flex items-center justify-end space-x-2">
                        <Link href={`/admin/products/${product.id}/edit`}>
                          <Button variant="outline">
                            <PencilLine />
                          </Button>
                        </Link>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="destructive">
                              <Trash />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogTitle>
                              Você tem certeza que deseja deletar esse produto?
                            </DialogTitle>
                            <DialogDescription>
                              Essa ação irá deletar permanentemente o produto{" "}
                              <b>{product.name}</b>
                            </DialogDescription>
                            <DialogFooter className="gap-2">
                              <DialogClose className="cursor-pointer">
                                Cancelar
                              </DialogClose>
                              <Link
                                href={`/admin/products/${product.id}`}
                                method="delete"
                                as="button"
                              >
                                <Button size="sm" variant="destructive">
                                  Deletar
                                </Button>
                              </Link>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Paginação */}
          <div className="mt-4 flex justify-end space-x-2">
            {products.links.map((link, i) => (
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
      </ProductsLayout>
    </AppLayout>
  );
}
