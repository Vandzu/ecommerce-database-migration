<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('order/index-orders', [
            'orders' => $request->user()
                ->orders()
                ->with(['items.product.firstImage', 'address', 'paymentMethod', 'items.review'])
                ->get(),
        ]);
    }

    public function indexApi(Request $request)
    {
        return [
            'props' => [
                'orders' => $request->user()
                    ->orders()
                    ->with(['items.product.firstImage', 'address', 'paymentMethod', 'items.review'])
                    ->get(),
            ]
        ];
    }
}
