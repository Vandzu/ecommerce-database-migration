<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class HomeDataController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('welcome', [
            'products' => $this->topProducts(),
            'categories' => $this->topCategories()
        ]);
    }

    private function topCategories()
    {
        $categories = Category::select('categories.id', 'categories.name', 'categories.icon')
            ->selectRaw('COALESCE(SUM(order_items.quantity), 0) as total_sales')
            ->join('products', 'products.category_id', '=', 'categories.id')
            ->join('order_items', 'order_items.product_id', '=', 'products.id')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.created_at', '>=', now()->subMonths(3))
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('total_sales')
            ->take(4)
            ->get();

        $topProducts = Product::select('products.*')
            ->selectRaw('SUM(order_items.quantity) as sales')
            ->join('order_items', 'order_items.product_id', '=', 'products.id')
            ->whereIn('products.category_id', $categories->pluck('id'))
            ->groupBy('products.id')
            ->orderByDesc('sales')
            ->get()
            ->groupBy('category_id')
            ->map->first();

        return $categories->map(function ($category) use ($topProducts) {
            $topProduct = $topProducts[$category->id] ?? null;
            return [
                'id'    => $category->id,
                'name'  => $category->name,
                'sales' => $category->total_sales,
                'image' => $topProduct?->images()->first()?->url,
                'icon'  => $category->icon
            ];
        });
    }


    private function topProducts()
    {
        $products = Product::select(
            'products.id',
            'products.name',
            'products.price',
            'products.category_id',
            DB::raw('COALESCE(SUM(order_items.quantity), 0) as sales'),
            DB::raw('COALESCE(AVG(reviews.rating), 0) as avg_rating'),
            DB::raw('COALESCE(SUM(order_items.quantity), 0) * COALESCE(AVG(reviews.rating), 0) as relevance'),
            DB::raw('COUNT(reviews.id) as reviews_count')
        )
            ->from('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->leftJoin('reviews', 'reviews.order_item_id', '=', 'order_items.id')
            ->with(['images' => fn($q) => $q->limit(1), 'category'])
            ->where('orders.created_at', '>=', now()->subMonths(3))
            ->groupBy('products.id', 'products.name', 'products.price', 'products.category_id')
            ->orderByDesc('relevance')
            ->take(6)
            ->get()
            ->map(function ($product) {
                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'price' => $product->price,
                    'image' => $product->images->first()?->url,
                    'rating' => (float) $product->avg_rating,
                    'totalReviews' => $product->reviews_count ?? 0,
                    'relevance' => (float) $product->relevance,
                    'category' => $product->category,
                ];
            });

        return $products;
    }
}
