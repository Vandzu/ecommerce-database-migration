<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CartItemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Use PostgreSQL connection explicitly
        $pgsql = DB::connection('pgsql');

        // Get all carts from PostgreSQL
        $carts = $pgsql->table('carts')->get();
        
        if ($carts->isEmpty()) {
            $this->command->warn('No carts found in PostgreSQL database. Please run CartSeeder first.');
            return;
        }

        // Get all products from PostgreSQL
        $products = $pgsql->table('products')->where('active', true)->pluck('id')->toArray();
        
        if (empty($products)) {
            $this->command->warn('No products found in PostgreSQL database. Please seed products first.');
            return;
        }

        $this->command->info('Seeding cart items for ' . $carts->count() . ' carts...');

        foreach ($carts as $cart) {
            // Random number of items per cart (1-5)
            $numberOfItems = fake()->numberBetween(1, 5);
            
            // Get random unique products for this cart
            $selectedProducts = fake()->randomElements($products, min($numberOfItems, count($products)));
            
            foreach ($selectedProducts as $productId) {
                $pgsql->table('cart_items')->insert([
                    'cart_id' => $cart->id,
                    'product_id' => $productId,
                    'quantity' => fake()->numberBetween(1, 5),
                    'created_at' => fake()->dateTimeBetween('-165 days', 'now'),
                ]);
            }
        }

        $totalCartItems = $pgsql->table('cart_items')->count();
        $this->command->info("Successfully seeded {$totalCartItems} cart items in PostgreSQL database.");
    }
}
