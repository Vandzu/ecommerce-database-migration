<?php

namespace Database\Seeders;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\User;
use Illuminate\Database\Seeder;

class CartSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::all();

        foreach ($users as $user) {
            if (Cart::where('user_id', $user->id)->doesntExist()) {
                $cart = Cart::create([
                    'user_id' => $user->id,
                ]);

                $products = \App\Models\Product::inRandomOrder()->take(fake()->numberBetween(1, 5))->get();
                foreach ($products as $product) {
                    CartItem::create([
                        'cart_id' => $cart->id,
                        'product_id' => $product->id,
                        'quantity' => fake()->numberBetween(1, 3),
                        'created_at' => now(),
                    ]);
                }
            }
        }
    }
}
