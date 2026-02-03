<?php

namespace App\Http\Middleware;

use App\Models\Product;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],
            'ziggy' => fn(): array => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'toast' => fn() => $request->session()->get('toast'),
            'cartItems' => fn() => $this->getCartItems($request),
        ];
    }

    /**
     * Get cart items with product data from the products collection
     *
     * @param Request $request
     * @return array
     */
    protected function getCartItems(Request $request): array
    {
        $user = $request->user();
        
        if (!$user || empty($user->cart['items'])) {
            return [];
        }

        $cartItems = $user->cart['items'];
        
        // Extract all product IDs from cart items
        $productIds = array_map(fn($item) => $item['productId'], $cartItems);
        
        // Fetch all products in one query
        $products = Product::whereIn('_id', $productIds ?? [])->get()->keyBy('_id');
        
        // Map cart items with their corresponding product data
        return array_values(array_filter(array_map(function($item) use ($products) {
            $productId = $item['productId']?->__toString();
            $product = $products->get($productId);
            
            // Skip if product not found (e.g., deleted product)
            if (!$product) {
                return null;
            }
            
            return [
                'product_id' => $productId,
                'quantity' => $item['quantity'],
                'product' => [
                    'id' => $product->_id,
                    'name' => $product->name,
                    'price' => $product->price,
                    'firstImage' => $product->images[0] ?? null,
                ],
            ];
        }, $cartItems)));
    }
}
