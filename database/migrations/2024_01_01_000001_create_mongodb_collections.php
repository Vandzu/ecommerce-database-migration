<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public $connection = 'mongodb';

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $db = DB::connection('mongodb')->getMongoDB();

        // Brands Collection
        $db->createCollection('brands', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['name', 'createdAt', 'updatedAt'],
                    'properties' => [
                        'name' => ['bsonType' => 'string'],
                        'description' => ['bsonType' => ['string', 'null']],
                        'createdAt' => ['bsonType' => 'date'],
                        'updatedAt' => ['bsonType' => 'date'],
                    ]
                ]
            ]
        ]);
        $db->brands->createIndex(['name' => 1], ['unique' => true]);

        // Categories Collection
        $db->createCollection('categories', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['name'],
                    'properties' => [
                        'name' => ['bsonType' => 'string'],
                        'description' => ['bsonType' => ['string', 'null']],
                        'icon' => ['bsonType' => ['string', 'null']],
                    ]
                ]
            ]
        ]);
        $db->categories->createIndex(['name' => 1], ['unique' => true]);

        // Products Collection
        $db->createCollection('products', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['name', 'price', 'stock', 'active', 'createdAt', 'updatedAt'],
                    'properties' => [
                        'name' => ['bsonType' => 'string'],
                        'description' => ['bsonType' => ['string', 'null']],
                        'price' => ['bsonType' => ['double', 'decimal']],
                        'stock' => ['bsonType' => 'int'],
                        'categoryId' => ['bsonType' => ['objectId', 'null']],
                        'brandId' => ['bsonType' => ['objectId', 'null']],
                        'active' => ['bsonType' => 'bool'],
                        'createdAt' => ['bsonType' => 'date'],
                        'updatedAt' => ['bsonType' => 'date'],
                        'images' => [
                            'bsonType' => 'array',
                            'items' => [
                                'bsonType' => 'object',
                                'required' => ['url', 'createdAt', 'updatedAt'],
                                'properties' => [
                                    'url' => ['bsonType' => 'string'],
                                    'createdAt' => ['bsonType' => 'date'],
                                    'updatedAt' => ['bsonType' => 'date'],
                                ]
                            ]
                        ],
                    ]
                ]
            ]
        ]);
        $db->products->createIndex(['name' => 'text', 'description' => 'text']);
        $db->products->createIndex(['categoryId' => 1]);
        $db->products->createIndex(['brandId' => 1]);
        $db->products->createIndex(['active' => 1]);

        // Users Collection
        $db->createCollection('users', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['name', 'email', 'password', 'isAdmin', 'createdAt', 'updatedAt'],
                    'properties' => [
                        'name' => ['bsonType' => 'string'],
                        'email' => ['bsonType' => 'string'],
                        'emailVerifiedAt' => ['bsonType' => ['date', 'null']],
                        'password' => ['bsonType' => 'string'],
                        'rememberToken' => ['bsonType' => ['string', 'null']],
                        'isAdmin' => ['bsonType' => 'bool'],
                        'createdAt' => ['bsonType' => 'date'],
                        'updatedAt' => ['bsonType' => 'date'],
                        'cart' => [
                            'bsonType' => ['object'],
                            'properties' => [
                                'addressId' => ['bsonType' => [
                                    'objectId',
                                    'null'
                                ]],
                                'paymentMethodId' => ['bsonType' => [
                                    'objectId',
                                    'null'
                                ]],
                                'items' => [
                                    'bsonType' => 'array',
                                    'items' => [
                                        'bsonType' => 'object',
                                        'required' => ['productId', 'quantity', 'createdAt'],
                                        'properties' => [
                                            'productId' => ['bsonType' => 'objectId'],
                                            'quantity' => ['bsonType' => 'int', 'minimum' => 1],
                                            'createdAt' => ['bsonType' => 'date']
                                        ]
                                    ]
                                ]
                            ]
                        ],
                        'addresses' => [
                            'bsonType' => 'array',
                            'items' => [
                                'bsonType' => 'object',
                                'required' => ['number', 'isDefault', 'createdAt', 'updatedAt'],
                                'properties' => [
                                    '_id' => ['bsonType' => 'objectId'],
                                    'street' => ['bsonType' => ['string', 'null']],
                                    'number' => ['bsonType' => 'string'],
                                    'complement' => ['bsonType' => ['string', 'null']],
                                    'district' => ['bsonType' => ['string', 'null']],
                                    'city' => ['bsonType' => ['string', 'null']],
                                    'state' => ['bsonType' => ['string', 'null']],
                                    'zipCode' => ['bsonType' => ['string', 'null']],
                                    'country' => ['bsonType' => ['string', 'null']],
                                    'isDefault' => ['bsonType' => 'bool'],
                                    'createdAt' => ['bsonType' => 'date'],
                                    'updatedAt' => ['bsonType' => 'date'],
                                ],
                                'additionalProperties' => false,
                            ],
                        ],
                        'paymentMethods' => [
                            'bsonType' => 'array',
                            'items' => [
                                'bsonType' => 'object',
                                'required' => ['type', 'createdAt', 'updatedAt'],
                                'properties' => [
                                    '_id' => ['bsonType' => 'objectId'],
                                    'type' => [
                                        'enum' => [1, 2, 3], // 1=Crédito, 2=PIX, 3=Boleto
                                    ],
                                    'createdAt' => ['bsonType' => 'date'],
                                    'updatedAt' => ['bsonType' => 'date'],
                                    'creditCard' => [
                                        'bsonType' => ['object', 'null'],
                                        'properties' => [
                                            'cardHolderName' => ['bsonType' => ['string', 'null']],
                                            'cardNumber' => ['bsonType' => ['string', 'null']],
                                            'expirationMonth' => ['bsonType' => ['string', 'null']],
                                            'expirationYear' => ['bsonType' => ['string', 'null']],
                                            'brand' => ['bsonType' => ['string', 'null']],
                                            'lastFourDigits' => ['bsonType' => ['string', 'null']],
                                        ],
                                        'additionalProperties' => false,
                                    ],
                                    'pix' => [
                                        'bsonType' => ['object', 'null'],
                                        'properties' => [
                                            'qrCode' => ['bsonType' => ['string', 'null']],
                                            'expirationDatetime' => ['bsonType' => ['date', 'null']],
                                        ],
                                        'additionalProperties' => false,
                                    ],
                                    'bankTicket' => [
                                        'bsonType' => ['object', 'null'],
                                        'properties' => [
                                            'barcode' => ['bsonType' => ['string', 'null']],
                                            'url' => ['bsonType' => ['string', 'null']],
                                            'expirationDate' => ['bsonType' => ['date', 'null']],
                                        ],
                                        'additionalProperties' => false,
                                    ],
                                ],
                                'additionalProperties' => false,
                            ],
                        ],
                    ]
                ]
            ]
        ]);
        $db->users->createIndex(['email' => 1], ['unique' => true]);
        $db->users->createIndex(['isAdmin' => 1]);

        $db->carts->createIndex(['userId' => 1], ['unique' => true]);

        // Orders Collection
        $db->createCollection('orders', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['userId', 'status', 'total', 'createdAt'],
                    'properties' => [
                        'userId' => ['bsonType' => 'objectId'],
                        'status' => [
                            'enum' => [
                                'pending',
                                'processing_payment',
                                'paid',
                                'processing_order',
                                'shipped',
                                'delivered',
                                'canceled',
                                'refunded',
                                'failed',
                                'returned'
                            ]
                        ],
                        'total' => ['bsonType' => ['double', 'decimal']],
                        'createdAt' => ['bsonType' => 'date'],
                        'address' => [
                            'bsonType' => ['object', 'null'],
                            'required' => ['number'],
                            'properties' => [
                                '_id' => ['bsonType' => 'objectId'],
                                'street' => ['bsonType' => ['string', 'null']],
                                'number' => ['bsonType' => 'string'],
                                'complement' => ['bsonType' => ['string', 'null']],
                                'district' => ['bsonType' => ['string', 'null']],
                                'city' => ['bsonType' => ['string', 'null']],
                                'state' => ['bsonType' => ['string', 'null']],
                                'zipCode' => ['bsonType' => ['string', 'null']],
                                'country' => ['bsonType' => ['string', 'null']],
                            ],
                        ],
                        'payment' => ['bsonType' => ['objectId', 'null']],
                        'items' => [
                            'bsonType' => 'array',
                            'items' => [
                                'bsonType' => 'object',
                                'required' => ['quantity', 'unitPrice', 'product', 'productId', 'createdAt'],
                                'properties' => [
                                    'productId' => ['bsonType' => 'objectId'],
                                    'quantity' => ['bsonType' => 'int'],
                                    'unitPrice' => ['bsonType' => 'double'],
                                    'createdAt' => ['bsonType' => 'date'],
                                    'product' => [
                                        'bsonType' => 'object',
                                        'required' => ['name', 'description', 'price'],
                                        'properties' => [
                                            'name' => ['bsonType' => 'string'],
                                            'description' => ['bsonType' => 'string'],
                                            'price' => ['bsonType' => 'double']
                                        ]
                                    ]
                                ]
                            ]
                        ],
                    ]
                ]
            ]
        ]);
        $db->orders->createIndex(['userId' => 1]);
        $db->orders->createIndex(['status' => 1]);
        $db->orders->createIndex(['createdAt' => -1]);

        $db->createCollection('reviews', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['orderId', 'productId', 'createdAt'],
                    'properties' => [
                        'orderId' => ['bsonType' => 'objectId'],
                        'productId' => ['bsonType' => 'objectId'],
                        'rating' => ['bsonType' => 'int', 'minimum' => 1, 'maximum' => 5],
                        'comment' => ['bsonType' => ['string', 'null']],
                        'createdAt' => ['bsonType' => 'date'],
                        'updatedAt' => ['bsonType' => 'date']
                    ]
                ]
            ]
        ]);
        $db->reviews->createIndex(['orderId' => 1]);
        $db->reviews->createIndex(['productId' => 1]);
        $db->reviews->createIndex(['createdAt' => -1]);

        // Sessions Collection
        $db->createCollection('sessions', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['payload', 'lastActivity'],
                    'properties' => [
                        'userId' => ['bsonType' => [
                            'objectId',
                            'null'
                        ]],
                        'payload' => ['bsonType' => 'string'],
                        'lastActivity' => ['bsonType' => 'date'],
                        'ipAddress' => ['bsonType' => 'string'],
                        'userAgent' => ['bsonType' => 'string']
                    ]
                ]
            ]
        ]);
        $db->sessions->createIndex(['userId' => 1]);
        $db->sessions->createIndex(['lastActivity' => -1]);

        // Password Reset Tokens Collection
        $db->createCollection('password_reset_tokens', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['email', 'token', 'createdAt'],
                    'properties' => [
                        'email' => ['bsonType' => 'string'],
                        'token' => ['bsonType' => 'string'],
                        'createdAt' => ['bsonType' => 'date']
                    ]
                ]
            ]
        ]);
        $db->password_reset_tokens->createIndex(['email' => 1], ['unique' => true]);
        $db->password_reset_tokens->createIndex(['createdAt' => -1]);

        // Personal Access Tokens Collection
        $db->createCollection('personal_access_tokens', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['tokenableType', 'tokenableId', 'name', 'token'],
                    'properties' => [
                        'tokenableType' => ['bsonType' => 'string'],
                        'tokenableId' => ['bsonType' => 'objectId'],
                        'name' => ['bsonType' => 'string'],
                        'token' => ['bsonType' => 'string'],
                        // Non-required fields may be absent or null; allow null alongside their primary type
                        'abilities' => ['bsonType' => ['string', 'null']],
                        'lastUsedAt' => ['bsonType' => ['date', 'null']],
                        'expiresAt' => ['bsonType' => ['date', 'null']],
                        'createdAt' => ['bsonType' => 'date'],
                        'updatedAt' => ['bsonType' => 'date']
                    ]
                ]
            ]
        ]);
        $db->personal_access_tokens->createIndex(['token' => 1], ['unique' => true]);
        $db->personal_access_tokens->createIndex(['tokenableType' => 1, 'tokenableId' => 1]);
        $db->personal_access_tokens->createIndex(['expiresAt' => 1]);

        // Cache Collection
        $db->createCollection('cache', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['key', 'value', 'expiration'],
                    'properties' => [
                        'key' => [
                            'bsonType' => 'string',
                            'description' => 'Unique key for the cache entry'
                        ],
                        'value' => [
                            'bsonType' => 'string',
                            'description' => 'Value associated with the cache key'
                        ],
                        'expiration' => [
                            'bsonType' => 'date',
                            'description' => 'Expiration date for the cache entry'
                        ]
                    ]
                ]
            ]
        ]);
        $db->cache->createIndex(['key' => 1], ['unique' => true]);
        $db->cache->createIndex(['expiration' => 1]);

        // Cache Locks Collection
        $db->createCollection('cache_locks', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['key', 'value', 'expiration'],
                    'properties' => [
                        'key' => [
                            'bsonType' => 'string',
                            'description' => 'Unique key for the cache lock entry'
                        ],
                        'owner' => [
                            'bsonType' => 'string',
                            'description' => 'Owner of the cache lock entry'
                        ],
                        'expiration' => [
                            'bsonType' => 'date',
                            'description' => 'Expiration date for the cache lock entry'
                        ]
                    ]
                ]
            ]
        ]);
        $db->cache_locks->createIndex(['key' => 1], ['unique' => true]);
        $db->cache_locks->createIndex(['expiration' => 1]);

        // Jobs Collection
        $db->createCollection('jobs', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['queue', 'payload', 'attempts', 'availableAt', 'createdAt'],
                    'properties' => [
                        'queue' => ['bsonType' => 'string'],
                        'payload' => ['bsonType' => 'string'],
                        'attempts' => ['bsonType' => 'int'],
                        'availableAt' => ['bsonType' => 'date'],
                        'createdAt' => ['bsonType' => 'date'],
                        'reservedAt' => ['bsonType' => [
                            'date',
                            'null'
                        ]]
                    ]
                ]
            ]
        ]);
        $db->jobs->createIndex(['queue' => 1]);
        $db->jobs->createIndex(['availableAt' => 1]);
        $db->jobs->createIndex(['createdAt' => 1]);

        // Failed Jobs Collection
        $db->createCollection('failed_jobs', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['uuid', 'connection', 'queue', 'payload', 'exception', 'failedAt'],
                    'properties' => [
                        'uuid' => ['bsonType' => 'string'],
                        'connection' => ['bsonType' => 'string'],
                        'queue' => ['bsonType' => 'string'],
                        'payload' => ['bsonType' => 'string'],
                        'exception' => ['bsonType' => 'string'],
                        'failedAt' => ['bsonType' => 'date']
                    ]
                ]
            ]
        ]);
        $db->failed_jobs->createIndex(['uuid' => 1], ['unique' => true]);
        $db->failed_jobs->createIndex(['failedAt' => -1]);

        // Job Batches Collection
        $db->createCollection('job_batches', [
            'validator' => [
                '$jsonSchema' => [
                    'bsonType' => 'object',
                    'required' => ['name', 'totalJobs', 'pendingJobs', 'failedJobs', 'failedJobIds', 'createdAt'],
                    'properties' => [
                        'name' => ['bsonType' => 'string'],
                        'totalJobs' => ['bsonType' => 'int'],
                        'pendingJobs' => ['bsonType' => 'int'],
                        'failedJobs' => ['bsonType' => 'int'],
                        'failedJobIds' => ['bsonType' => 'string'],
                        'createdAt' => ['bsonType' => 'date'],
                        'options' => ['bsonType' => [
                            'string',
                            'null'
                        ]],
                        'cancelledAt' => ['bsonType' => [
                            'date',
                            'null'
                        ]],
                        'finishedAt' => ['bsonType' => [
                            'date',
                            'null'
                        ]]
                    ]
                ]
            ]
        ]);
        $db->job_batches->createIndex(['createdAt' => 1]);
        $db->job_batches->createIndex(['finishedAt' => 1]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $db = DB::connection('mongodb')->getMongoDB();

        $collections = [
            'brands',
            'categories',
            'products',
            'users',
            'carts',
            'orders',
            'reviews',
            'sessions',
            'password_reset_tokens',
            'personal_access_tokens',
            'cache',
            'cache_locks',
            'jobs',
            'failed_jobs',
            'job_batches'
        ];

        foreach ($collections as $collection) {
            $db->dropCollection($collection);
        }
    }
};
