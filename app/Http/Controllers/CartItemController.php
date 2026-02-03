<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\Request;
use MongoDB\BSON\ObjectId;

class CartItemController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        
        // Get cart items from embedded cart in user document
        $cartItems = $user->cart['items'] ?? [];
        
        // Load product details for each cart item
        if (!empty($cartItems)) {
            $productIds = collect($cartItems)->pluck('productId')->toArray();
            $products = Product::whereIn('_id', $productIds)->get()->keyBy('_id');
            
            $cartItems = collect($cartItems)->map(function ($item) use ($products) {
                $productId = (string) $item['productId'];
                $product = $products->get($productId);
                
                return [
                    'product_id' => $productId,
                    'quantity' => $item['quantity'],
                    'created_at' => $item['createdAt'],
                    'product' => $product ? [
                        'id' => (string) $product->_id,
                        'name' => $product->name,
                        'price' => $product->price,
                        'stock' => $product->stock,
                        'image' => $product->images[0] ?? null,
                    ] : null,
                ];
            })->filter(fn($item) => $item['product'] !== null)->values();
        }
        
        return response()->json([
            'items' => $cartItems,
            'address_id' => isset($user->cart['addressId']) ? (string) $user->cart['addressId'] : null,
            'payment_method_id' => isset($user->cart['paymentMethodId']) ? (string) $user->cart['paymentMethodId'] : null,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => 'array',
            'items.*.product_id' => 'required|exists:products,_id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        /** @var \App\Models\User $user */
        $user = $request->user();

        // Build the new cart items array
        $cartItems = collect($validated['items'])->map(function ($item) {
            return [
                'productId' => new ObjectId($item['product_id']),
                'quantity' => (int) $item['quantity'],
                'createdAt' => now(),
            ];
        })->toArray();

        // Persist by assigning the embedded cart and saving the model.
        $user->cart = array_merge($user->cart ?? [], [
            'items' => $cartItems,
        ]);
        $user->save();

        return response()->json(['message' => 'Carrinho sincronizado com sucesso']);
    }
}
