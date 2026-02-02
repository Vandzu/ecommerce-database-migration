<?php

namespace Database\Seeders;

use App\Models\Cart;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        try {
            User::factory(5000)->create()->each(function ($user) {
                if (Cart::where('user_id', $user->id)->doesntExist()) {
                    Cart::create([
                        'user_id' => $user->id,
                    ]);
                }
            });
        } catch (\Exception $e) {
        }
    }
}
