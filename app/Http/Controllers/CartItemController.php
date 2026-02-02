<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\Request;

class CartItemController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $cartItems = $user->cart()->cartItems()->with('items.product')->firstOrCreate();
        return response()->json($cartItems);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => 'array',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        /** @var \App\Models\User $user */
        $user = $request->user();

        $productIds = collect($validated['items'])->pluck('product_id');

        CartItem::join('carts', 'carts.id', '=', 'cart_items.cart_id')
            ->where('user_id', $user->id)
            ->whereNotIn('product_id', $productIds)
            ->delete();

        $userCart = $request->user()->cart->id;
        foreach ($validated['items'] as $item) {
            CartItem::updateOrCreate(
                [
                    'cart_id' => $userCart,
                    'product_id' => $item['product_id'],
                ],
                [
                    'quantity' => $item['quantity'],
                ]
            );
        }

        return response()->json(['message' => 'Carrinho sincronizado com sucesso']);
    }
}
