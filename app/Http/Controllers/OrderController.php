<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use MongoDB\BSON\ObjectId;

class OrderController extends Controller
{
    private function getOrderWithDetails(Request $request)
    {
        return Order::raw(function ($collection) use ($request) {
            return $collection->aggregate([
                [
                    '$match' => [
                        'userId' => new ObjectId($request->user()->id)
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'users',
                        'localField' => 'userId',
                        'foreignField' => '_id',
                        'as' => 'user'
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$user',
                        'preserveNullAndEmptyArrays' => true
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$items',
                        'preserveNullAndEmptyArrays' => true
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'products',
                        'localField' => 'items.productId',
                        'foreignField' => '_id',
                        'as' => 'itemProduct'
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$itemProduct',
                        'preserveNullAndEmptyArrays' => true
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'reviews',
                        'let' => [
                            'productId' => '$items.productId',
                            'orderId' => '$_id'
                        ],
                        'pipeline' => [
                            [
                                '$match' => [
                                    '$expr' => [
                                        '$and' => [
                                            ['$eq' => ['$productId', '$$productId']],
                                            ['$eq' => ['$orderId', '$$orderId']]
                                        ]
                                    ]
                                ]
                            ]
                        ],
                        'as' => 'itemReview'
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$itemReview',
                        'preserveNullAndEmptyArrays' => true
                    ]
                ],
                [
                    '$addFields' => [
                        'items.review' => '$itemReview',
                        'items.product.firstImage' => [
                            '$arrayElemAt' => ['$itemProduct.images', 0]
                        ],
                        'items.productId' => [
                            '$toString' => '$items.productId'
                        ]
                    ]
                ],
                [
                    '$group' => [
                        '_id' => '$_id',
                        'userId' => ['$first' => '$userId'],
                        'user' => ['$first' => '$user'],
                        'status' => ['$first' => '$status'],
                        'totalAmount' => ['$first' => '$totalAmount'],
                        'createdAt' => ['$first' => '$createdAt'],
                        'updatedAt' => ['$first' => '$updatedAt'],
                        'items' => ['$push' => '$items']
                    ]
                ],
                [
                    '$sort' => ['createdAt' => -1]
                ]
            ]);
        });
    }

    public function index(Request $request)
    {
        return Inertia::render('order/index-orders', [
            'orders' => $this->getOrderWithDetails($request),
        ]);
    }


    public function indexApi(Request $request)
    {
        return [
            'props' => [
                'orders' => $this->getOrderWithDetails($request),
            ]
        ];
    }
}
