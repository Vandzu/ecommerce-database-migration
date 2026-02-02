<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\BankTicketDetail;
use App\Models\CreditCardDetail;
use App\Models\Order;
use App\Models\PixDetail;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class PaymentSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()
            ->leftJoin('payment_methods', 'users.id', '=', 'payment_methods.user_id')
            ->groupBy('users.id')
            ->having(DB::raw('COUNT(payment_methods.id)'), '<=', 1)
            ->get([
                'users.id',
                'users.name',
            ]);

        foreach ($users as $user) {
            PaymentMethod::factory()->count(rand(2, 4))->create([
                'user_id' => $user->id,
            ])->each(function ($method) use ($user) {
                switch ($method->type) {
                    case 1:
                        CreditCardDetail::factory()->create([
                            'payment_method_id' => $method->id,
                            'card_holder_name' => $user->name,
                        ]);
                        break;
                    case 2:
                        PixDetail::factory()->create([
                            'payment_method_id' => $method->id,
                        ]);
                        break;
                    case 3:
                        BankTicketDetail::factory()->create([
                            'payment_method_id' => $method->id,
                        ]);
                        break;
                }
            });
        }

        $orders = Order::query()
            ->leftJoin('payments', 'orders.id', '=', 'payments.order_id')
            ->where('payments.id', null)
            ->get([
                'orders.id',
            ]);

        foreach ($orders as $order) {
            Payment::factory()->create([
                'order_id' => $order->id,
            ]);
        }
    }
}
