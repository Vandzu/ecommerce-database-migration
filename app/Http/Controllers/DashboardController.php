<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __construct(
        private $status = ['paid', 'delivered', 'processing_order', 'shipped']
    ) {}

    public function index()
    {
        return Inertia::render('admin/dashboard');
    }
    public function overview()
    {
        $totalOrders = Order::count();
        $totalRevenue = Order::whereIn('status', $this->status)->sum('total');
        $averageTicket = $totalOrders ? $totalRevenue / $totalOrders : 0;
        $newCustomers = User::whereDate('created_at', now()->toDateString())->count();

        return response()->json([
            'totalOrders' => $totalOrders,
            'totalRevenue' => $totalRevenue,
            'averageTicket' => round($averageTicket, 2),
            'newCustomersToday' => $newCustomers,
        ]);
    }

    public function ordersByStatus()
    {
        $data = Order::raw(function($collection) {
                    return $collection->aggregate([
                        [
                            '$group' => [
                                '_id' => '$status',
                                'total' => ['$sum' => 1]
                            ]
                        ],
                        [
                            '$project' => [
                                '_id' => 0,
                                'status' => '$_id',
                                'total' => 1
                            ]
                        ]
                    ]);
                });

        return response()->json($data);
    }

    public function topProducts()
    {
        $data = Order::raw(function ($collection) {
            return $collection->aggregate([
                [
                    '$match' => [
                        'status' => ['$in' => $this->status],
                    ],
                ],
                [
                    '$unwind' => [
                        'path' => '$items',
                        'preserveNullAndEmptyArrays' => false,
                    ],
                ],
                [
                    '$group' => [
                        '_id' => '$items.productId',
                        'name' => ['$first' => '$items.product.name'],
                        'total_sold' => ['$sum' => '$items.quantity'],
                    ],
                ],
                ['$sort' => ['total_sold' => -1]],
                ['$limit' => 5],
                [
                    '$project' => [
                        '_id' => 0,
                        'productId' => ['$toString' => '$_id'],
                        'name' => 1,
                        'total_sold' => 1,
                    ],
                ],
            ]);
        });

        return response()->json($data);
    }

    public function lowStockProducts()
    {
        $data = Product::where('stock', '<=', 5)
            ->orderBy('stock', 'asc')
            ->get(['id', 'name', 'stock']);

        return response()->json($data);
    }

    public function topCustomers()
    {
        $data = User::raw(function($collection) {
            return $collection->aggregate([
                [
                    '$lookup' => [
                        'from' => 'orders',
                        'localField' => '_id',
                        'foreignField' => 'userId',
                        'as' => 'orders'
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$orders',
                        'preserveNullAndEmptyArrays' => false
                    ]
                ],
                [
                    '$match' => [
                        'orders.status' => ['$in' => $this->status]
                    ]
                ],
                [
                    '$group' => [
                        '_id' => '$_id',
                        'name' => ['$first' => '$name'],
                        'email' => ['$first' => '$email'],
                        'orders_count' => ['$sum' => 1],
                        'total_spent' => ['$sum' => '$orders.total']
                    ]
                ],
                [
                    '$sort' => ['total_spent' => -1]
                ],
                [
                    '$limit' => 10
                ],
                [
                    '$project' => [
                        '_id' => 0,
                        'userId' => ['$toString' => '$_id'],
                        'name' => 1,
                        'email' => 1,
                        'orders_count' => 1,
                        'total_spent' => 1
                    ]
                ]
            ]);
        });

        return response()->json($data);
    }
}
