<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\User;
use Illuminate\Database\Seeder;

class AddressSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::leftJoin('addresses', 'users.id', '=', 'addresses.user_id')
            ->whereNull('addresses.id')
            ->groupBy('users.id')
            ->get([
                'users.id',
            ]);

        foreach ($users as $user) {
            $addresses = Address::factory()->count(rand(1, 3))->create([
                'user_id' => $user->id,
            ]);

            // Marca um endereço como padrão
            if ($addresses->count() > 0) {
                $addresses->random()->update(['is_default' => true]);
            }
        }
    }
}
