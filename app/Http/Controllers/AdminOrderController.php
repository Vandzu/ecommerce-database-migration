<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AdminOrderController extends Controller
{
    public function index()
    {
        $orders = Order::with(['user', 'items.product.firstImage', 'address', 'paymentMethod'])
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return Inertia::render('admin/index-orders', [
            'orders' => $orders
        ]);
    }

    public function updateStatus(Request $request, Order $order)
    {
        $request->validate([
            'status' => 'required|string|in:pending,processing_payment,paid,processing_order,shipped,delivered,cancelled,refunded,failed,returned'
        ]);

        $order->status = $request->status;
        $order->save();

        return redirect()->back()->with('success', 'Status atualizado com sucesso!');
    }

    public function indexApi()
    {
        return [
            'props' => [
                'orders' => Order::with(['user', 'items.product.firstImage', 'address', 'paymentMethod'])
                    ->orderBy('created_at', 'desc')
                    ->paginate(10)
            ]
        ];
    }
}
