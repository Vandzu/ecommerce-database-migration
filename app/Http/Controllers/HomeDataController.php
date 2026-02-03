<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeDataController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('welcome', [
            'products' => $this->topProducts(),
            'categories' => $this->topCategories()
        ]);
    }

    private function topCategories()
    {
        $threeMonthsAgo = new \MongoDB\BSON\UTCDateTime(now()->subMonths(3)->timestamp * 1000);

        // Use MongoDB aggregation pipeline to calculate everything in the database
        $topCategories = Order::raw(function ($collection) use ($threeMonthsAgo) {
            return $collection->aggregate([
                // 1. Filter orders from last 3 months
                [
                    '$match' => [
                        'createdAt' => ['$gte' => $threeMonthsAgo]
                    ]
                ],
                // 2. Unwind order items to work with individual products
                [
                    '$unwind' => '$items'
                ],
                // 3. Group by productId to calculate total sales per product
                [
                    '$group' => [
                        '_id' => '$items.productId',
                        'productSales' => ['$sum' => '$items.quantity']
                    ]
                ],
                // 4. Lookup product details to get categoryId
                [
                    '$lookup' => [
                        'from' => 'products',
                        'localField' => '_id',
                        'foreignField' => '_id',
                        'as' => 'product'
                    ]
                ],
                // 5. Unwind product array
                [
                    '$unwind' => [
                        'path' => '$product',
                        'preserveNullAndEmptyArrays' => false
                    ]
                ],
                // 6. Group by categoryId to get total sales and top product per category
                [
                    '$group' => [
                        '_id' => '$product.categoryId',
                        'totalSales' => ['$sum' => '$productSales'],
                        'topProduct' => [
                            '$max' => [
                                'sales' => '$productSales',
                                'productId' => '$_id',
                                'images' => '$product.images'
                            ]
                        ]
                    ]
                ],
                // 7. Lookup category details
                [
                    '$lookup' => [
                        'from' => 'categories',
                        'localField' => '_id',
                        'foreignField' => '_id',
                        'as' => 'category'
                    ]
                ],
                // 8. Unwind category array
                [
                    '$unwind' => [
                        'path' => '$category',
                        'preserveNullAndEmptyArrays' => false
                    ]
                ],
                // 9. Project final structure
                [
                    '$project' => [
                        '_id' => '$category._id',
                        'name' => '$category.name',
                        'icon' => '$category.icon',
                        'totalSales' => 1,
                        'topProductImage' => [
                            '$cond' => [
                                'if' => [
                                    '$and' => [
                                        ['$isArray' => '$topProduct.images'],
                                        ['$gt' => [['$size' => '$topProduct.images'], 0]]
                                    ]
                                ],
                                'then' => ['$arrayElemAt' => ['$topProduct.images.url', 0]],
                                'else' => null
                            ]
                        ]
                    ]
                ],
                // 10. Sort by total sales descending
                [
                    '$sort' => ['totalSales' => -1]
                ],
                // 11. Limit to top 4 categories
                [
                    '$limit' => 4
                ]
            ]);
        });

        // Format the results
        return collect($topCategories)->map(function ($category) {
            return [
                'id'    => $category['_id'],
                'name'  => $category['name'],
                'sales' => $category['totalSales'],
                'image' => $category['topProductImage'] ?? null,
                'icon'  => $category['icon'] ?? null
            ];
        });
    }


    private function topProducts()
    {
        $threeMonthsAgo = new \MongoDB\BSON\UTCDateTime(now()->subMonths(3)->timestamp * 1000);

        $topProducts = Order::raw(function ($collection) use ($threeMonthsAgo) {
            return $collection->aggregate([
                [
                    '$match' => [
                        'createdAt' => ['$gte' => $threeMonthsAgo]
                    ]
                ],
                [
                    '$unwind' => '$items'
                ],
                [
                    '$group' => [
                        '_id' => '$items.productId',
                        'totalSales' => ['$sum' => '$items.quantity']
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'products',
                        'localField' => '_id',
                        'foreignField' => '_id',
                        'as' => 'product'
                    ]
                ],
                [
                    '$unwind' => [
                        'path' => '$product',
                        'preserveNullAndEmptyArrays' => false
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'reviews',
                        'let' => ['productId' => '$_id'],
                        'pipeline' => [
                            [
                                '$match' => [
                                    '$expr' => [
                                        '$and' => [
                                            ['$eq' => ['$productId', '$$productId']],
                                        ]
                                    ]
                                ]
                            ],
                            [
                                '$group' => [
                                    '_id' => null,
                                    'avgRating' => ['$avg' => '$rating'],
                                    'reviewsCount' => ['$sum' => 1],
                                    'firstImage' => ['$first' => '$images.url']
                                ]
                            ],
                            [
                                '$project' => [
                                    '_id' => 1,
                                    'name' => 1,
                                    'price' => 1,
                                    'categoryId' => 1,
                                    'avgRating' => 1,
                                    'reviewsCount' => 1,
                                    'firstImage' => 1
                                ]
                            ]
                        ],
                        'as' => 'reviewStats'
                    ]
                ],
                [
                    '$lookup' => [
                        'from' => 'categories',
                        'localField' => 'product.categoryId',
                        'foreignField' => '_id',
                        'pipeline' => [
                            [
                                '$project' => [
                                    '_id' => 1,
                                    'name' => 1,
                                    'icon' => 1
                                ]
                            ]
                        ],
                        'as' => 'category'
                    ]
                ],
                [
                    '$project' => [
                        '_id' => '$product._id',
                        'name' => '$product.name',
                        'price' => '$product.price',
                        'images' => '$product.images',
                        'sales' => '$totalSales',
                        'avgRating' => [
                            '$ifNull' => [
                                ['$arrayElemAt' => ['$reviewStats.avgRating', 0]],
                                0
                            ]
                        ],
                        'reviewsCount' => [
                            '$ifNull' => [
                                ['$arrayElemAt' => ['$reviewStats.reviewsCount', 0]],
                                0
                            ]
                        ],
                        'category' => ['$arrayElemAt' => ['$category', 0]],
                        'relevance' => [
                            '$multiply' => [
                                '$totalSales',
                                [
                                    '$ifNull' => [
                                        ['$arrayElemAt' => ['$reviewStats.avgRating', 0]],
                                        0
                                    ]
                                ]
                            ]
                        ]
                    ]
                ],
                [
                    '$sort' => ['relevance' => -1]
                ],
                [
                    '$limit' => 6
                ],
            ], ['allowDiskUse' => true]);
        });

        return collect($topProducts)->map(function ($product) {
            return [
                'id' => $product['_id'],
                'name' => $product['name'],
                'price' => $product['price'],
                'image' => $product['image'] ?? null,
                'rating' => (float) ($product['avgRating'] ?? 0),
                'totalReviews' => $product['reviewsCount'] ?? 0,
                'relevance' => (float) ($product['relevance'] ?? 0),
                'category' => $product['category'] ?? null,
            ];
        });
    }
}
