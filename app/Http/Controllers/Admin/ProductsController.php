<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProductsController extends Controller
{
    private int|null $productId = null;

    public function index(Request $request): Response
    {
        return Inertia::render('admin/index-products', [
            'products' => Product::with('category')
                ->when($request->search, function ($query, $search) {
                    $query->where('name', 'ILIKE', "%{$search}%");
                })
                ->paginate(10),
            'search' => $request->search
        ]);
    }

    /**
     * Show the products's create page.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('admin/create-products', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'categories' => Category::all(),
            'brands' => Brand::all()
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'brand_id' => ['required', 'integer', 'exists:brands,id'],
            'active' => ['required', 'boolean'],
            'stock' => ['required', 'integer'],
            'images' => ['nullable', 'array'],
            'images.*' => ['image', 'max:5120'],
        ]);

        DB::beginTransaction();

        try {
            $product = Product::create([
                'name' => $request->name,
                'description' => $request->description,
                'price' => $request->price,
                'category_id' => $request->category_id,
                'brand_id' => $request->brand_id,
                'active' => $request->active,
                'stock' => $request->stock,
            ]);

            $this->productId = $product->id;

            if ($request->hasFile('images')) {
                foreach ($request->file('images') as $image) {
                    $imageUrl = $image->store("products/{$product->id}", 'public');
                    ProductImage::create([
                        'product_id' => $product->id,
                        'image_url' => $imageUrl,
                    ]);
                }
            }

            DB::commit();

            return redirect(route('products'))
                ->with('toast', [
                    'type' => 'success',
                    'message' => 'Produto criado com sucesso!',
                ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            if ($this->productId) {
                Storage::disk('public')->deleteDirectory("products/{$this->productId}");
            }

            Log::error('Erro ao salvar produto: ' . $e->getMessage());

            return redirect()->back()
                ->withInput()
                ->with('toast', [
                    'type' => 'error',
                    'message' => 'Erro ao salvar produto: ' . $e->getMessage(),
                ]);
        }
    }


    public function edit(Request $request): Response
    {
        return Inertia::render('admin/create-products', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'categories' => Category::all(),
            'brands' => Brand::all(),
            'product' => [
                ...Product::find($request->id)->toArray(),
                'images' => ProductImage::where('product_id', $request->id)->get()
            ]
        ]);
    }

    /**
     * Update the product's data.
     */
    public function update(Request $request, int $productId): RedirectResponse
    {
        try {
            $request->validate([
                'name' => ['required', 'string', 'max:255'],
                'description' => ['required', 'string'],
                'price' => ['required', 'numeric', 'min:0'],
                'category_id' => ['required', 'integer', 'exists:categories,id'],
                'brand_id' => ['required', 'integer', 'exists:brands,id'],
                'active' => ['required', 'boolean'],
                'stock' => ['required', 'integer'],
                'images_ids' => ['array', 'exists:product_images,id'],
            ]);

            DB::beginTransaction();

            Product::find($productId)->update([
                'name' => $request->name,
                'description' => $request->description,
                'price' => $request->price,
                'category_id' => $request->category_id,
                'brand_id' => $request->brand_id,
                'active' => $request->active,
                'stock' => $request->stock,
            ]);

            $this->productId = $productId;

            if ($request->has('images_ids')) {
                $productImages = ProductImage::whereIn('id', $request->images_ids)
                    ->where('product_id', $productId)
                    ->select(['id', 'image_url'])
                    ->get();

                foreach ($productImages as $productImage) {
                    Storage::disk('public')->delete($productImage->image_url);
                }

                ProductImage::where('product_id', $productId)
                    ->whereNotIn('id', $request->images_ids)
                    ->delete();
            } else {
                ProductImage::where('product_id', $productId)
                    ->delete();
                Storage::disk('public')->deleteDirectory("products/{$productId}");
            }

            if ($request->hasFile('images')) {
                foreach ($request->file('images') as $image) {
                    $imageUrl = $image->store("products/{$productId}", 'public');
                    ProductImage::create([
                        'product_id' => $productId,
                        'image_url' => $imageUrl,
                    ]);
                }
            }

            DB::commit();

            return redirect(route('products'))
                ->with('toast', [
                    'type' => 'success',
                    'message' => 'Produto atualizado com sucesso!',
                ]);
        } catch (\Exception $e) {
            DB::rollBack();

            if ($this->productId) {
                Storage::disk('public')->deleteDirectory("products/{$this->productId}");
            }

            Log::error('Erro ao atualizar produto: ' . $e->getMessage());
            return redirect()->back()
                ->withInput()
                ->with('toast', [
                    'type' => 'error',
                    'message' => 'Erro ao atualizar produto: ' . $e->getMessage(),
                ]);
        }
    }

    public function delete(Request $request): RedirectResponse
    {
        try {
            DB::beginTransaction();
            ProductImage::where('product_id', $request->id)
                ->delete();
            Product::find($request->id)->delete();
            Storage::disk('public')->deleteDirectory("products/{$request->id}");
            DB::commit();
            return redirect(route('products'))
                ->with('toast', [
                    'type' => 'success',
                    'message' => 'Produto excluído com sucesso!',
                ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Erro ao excluir produto: ' . $e->getMessage());
            return redirect()->back()
                ->with('toast', [
                    'type' => 'error',
                    'message' => 'Erro ao excluir produto: ' . $e->getMessage(),
                ]);
        }
    }

    public function searchProducts(Request $request)
    {
        return Product::query()
            ->when($request->q, function ($query, $search) {
                $query->where('name', 'ILIKE', "%{$search}%");
            })
            ->limit(10)
            ->get();
    }

    public function show(string $id): Response
    {
        $product = Product::with(['category', 'brand'])->findOrFail($id);
        $images = ProductImage::where('product_id', $id)->get(['id', 'image_url']);
        $reviews = Review::query()
            ->select([
                'reviews.id',
                'reviews.rating',
                'reviews.comment',
                'reviews.created_at',
                'users.name as user_name',
            ])
            ->join('order_items', 'reviews.order_item_id', '=', 'order_items.id')
            ->leftJoin('orders', 'order_items.order_id', '=', 'orders.id')
            ->leftJoin('users', 'orders.user_id', '=', 'users.id')
            ->where('order_items.product_id', $id)
            ->orderByDesc('reviews.created_at')
            ->get();

        return Inertia::render('product-details', [
            'product' => [
                ...$product->toArray(),
                'images' => $images->map(fn($img) => [
                    'id' => (string) $img->id,
                    'image_url' => $img->image_url
                ]),
                'category' => $product->category ? [
                    'id' => (string) $product->category->id,
                    'name' => $product->category->name,
                    'icon' => $product->category->icon,
                    'description' => $product->category->description
                ] : null,
                'brand' => $product->brand ? [
                    'id' => (string) $product->brand->id,
                    'name' => $product->brand->name
                ] : null,
                'price' => $product->price !== null ? number_format($product->price, 2, '.', '') : null
            ],
            'reviews' => collect($reviews)->map(fn($review) => [
                'id' => (string) $review->id,
                'rating' => $review->rating,
                'comment' => $review->comment,
                'created_at' => $review->created_at,
                'user_name' => $review->user_name ?? 'Anônimo'
            ])->toArray()
        ]);
    }

    public function createApi(Request $request)
    {
        return [
            'categories' => Category::all(),
            'brands' => Brand::all()
        ];
    }

    public function indexApi(Request $request)
    {
        return [
            'props' => [
                'products' => Product::with('category')
                    ->when($request->search, function ($query, $search) {
                        $query->where('name', 'ILIKE', "%{$search}%");
                    })
                    ->paginate(10)
            ]
        ];
    }
}
