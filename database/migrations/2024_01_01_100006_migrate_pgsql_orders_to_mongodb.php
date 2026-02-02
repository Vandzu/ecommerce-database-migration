<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use MongoDB\BSON\UTCDateTime as MongoUTCDateTime;
use MongoDB\BSON\ObjectId as MongoObjectId;

return new class extends Migration
{
    public $connection = 'mongodb';

    public function up(): void
    {
        $pgsql = DB::connection('pgsql');
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();

        echo "Migrando orders em lotes...\n";

        $ordersQuery = $pgsql->table('orders')->orderBy('id');
        $batchSize = 1000; // tune based on memory/network

        $ordersQuery->chunk($batchSize, function ($orders) use ($pgsql, $db) {
            // Prefetch related data to avoid N+1
            $orderIds = $orders->pluck('id')->all();
            $addressIds = $orders->pluck('address_id')->filter()->unique()->all();

            $addresses = [];
            if (!empty($addressIds)) {
                foreach ($pgsql->table('addresses')->whereIn('id', $addressIds)->get() as $addr) {
                    $addresses[$addr->id] = [
                        '_id' => new \MongoDB\BSON\ObjectId(str_pad(dechex($addr->id), 24, '0', STR_PAD_LEFT)),
                        'street' => $addr->street,
                        'number' => $addr->number,
                        'complement' => $addr->complement,
                        'district' => $addr->district,
                        'city' => $addr->city,
                        'state' => $addr->state,
                        'zipCode' => $addr->zip_code,
                        'country' => $addr->country,
                    ];
                }
            }

            $paymentsByOrder = [];
            foreach ($pgsql->table('payments')->whereIn('order_id', $orderIds)->get() as $pay) {
                $paymentsByOrder[$pay->order_id] = $pay; // last wins; adjust if multiple
            }

            $items = $pgsql->table('order_items')->whereIn('order_id', $orderIds)->get();
            $productIds = $items->pluck('product_id')->unique()->all();

            $products = [];
            if (!empty($productIds)) {
                foreach ($pgsql->table('products')->whereIn('id', $productIds)->get() as $product) {
                    $products[$product->id] = $product;
                }
            }

            // Group items by order
            $itemsByOrder = [];
            foreach ($items as $item) {
                $product = $products[$item->product_id] ?? null;
                $orderItem = [
                    '_id' => new \MongoDB\BSON\ObjectId(),
                    'productId' => new \MongoDB\BSON\ObjectId(str_pad(dechex($item->product_id), 24, '0', STR_PAD_LEFT)),
                    'product' => $product ? [
                        'name' => $product->name,
                        'description' => $product->description,
                        'price' => (float) $product->price,
                    ] : null,
                    'quantity' => (int) $item->quantity,
                    'unitPrice' => (float) $item->unit_price,
                    'createdAt' => $this->toMongoDate($item->created_at),
                ];
                $itemsByOrder[$item->order_id][] = $orderItem;
            }

            // Build documents and bulk insert
            $docs = [];
            foreach ($orders as $order) {
                $mongoId = new \MongoDB\BSON\ObjectId(str_pad(dechex($order->id), 24, '0', STR_PAD_LEFT));
                $address = $order->address_id ? ($addresses[$order->address_id] ?? null) : null;
                $paymentRecord = $paymentsByOrder[$order->id] ?? null;
                $paymentMethodId = $paymentRecord ? $order->payment_method_id : null;

                $doc = [
                    '_id' => $mongoId,
                    'userId' => new \MongoDB\BSON\ObjectId(str_pad(dechex($order->user_id), 24, '0', STR_PAD_LEFT)),
                    'address' => $address,
                    'status' => $order->status,
                    'total' => (float) $order->total,
                    'createdAt' => $this->toMongoDate($order->created_at),
                    'items' => $itemsByOrder[$order->id] ?? [],
                ];

                if ($paymentMethodId) {
                    $doc['payment'] = new \MongoDB\BSON\ObjectId(str_pad(dechex($paymentMethodId), 24, '0', STR_PAD_LEFT));
                }

                $docs[] = $doc;
            }

            if (!empty($docs)) {
                $db->selectCollection('orders')->insertMany($docs, ['ordered' => false]);
            }
        });
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('orders')->drop();
        } catch (\Throwable $e) {
            // ignore if collection does not exist
        }
    }

    private function toMongoDate($timestamp): ?\MongoDB\BSON\UTCDateTime
    {
        if (!$timestamp) {
            return null;
        }
        if (is_string($timestamp)) {
            $timestamp = strtotime($timestamp);
        }
        return new \MongoDB\BSON\UTCDateTime($timestamp * 1000);
    }

    /**
     * Print MongoDB $jsonSchema validation error details to identify failing fields/paths.
     * Compatible with MongoDB server's DocumentValidationFailure (code 121) structure.
     */
    private function printSchemaValidationDetails(array $details, string $path = '$'): void
    {
        // Top-level container usually under 'schemaRulesNotSatisfied'
        if (isset($details['schemaRulesNotSatisfied']) && is_array($details['schemaRulesNotSatisfied'])) {
            foreach ($details['schemaRulesNotSatisfied'] as $rule) {
                $this->printSchemaValidationDetails($rule, $path);
            }
            return;
        }

        // Properties in objects that didn't satisfy constraints
        if (isset($details['propertiesNotSatisfied']) && is_array($details['propertiesNotSatisfied'])) {
            foreach ($details['propertiesNotSatisfied'] as $prop) {
                $propName = $prop['propertyName'] ?? '?';
                $propPath = $path . '.' . $propName;
                echo "   - field: {$propPath}\n";
                if (isset($prop['details']) && is_array($prop['details'])) {
                    foreach ($prop['details'] as $d) {
                        $this->printSchemaValidationDetails($d, $propPath);
                    }
                }
            }
            // no return, rules may continue below as leafs
        }

        // Items in arrays that didn't satisfy constraints
        if (isset($details['itemsNotSatisfied']) && is_array($details['itemsNotSatisfied'])) {
            foreach ($details['itemsNotSatisfied'] as $item) {
                $idx = $item['itemIndex'] ?? '?';
                $itemPath = $path . '[' . $idx . ']';
                echo "   - item: {$itemPath}\n";
                if (isset($item['details']) && is_array($item['details'])) {
                    foreach ($item['details'] as $d) {
                        $this->printSchemaValidationDetails($d, $itemPath);
                    }
                }
            }
        }

        // Leaf rule information (operator, reason, expected vs received)
        if (isset($details['operatorName'])) {
            $op = $details['operatorName'];
            $reason = $details['reason'] ?? '';
            $specified = isset($details['specifiedAs']) ? json_encode($details['specifiedAs']) : '';
            $consideredType = $details['consideredType'] ?? '';
            $consideredValue = array_key_exists('consideredValue', $details) ? json_encode($details['consideredValue']) : '';
            echo "     rule: {$op}; reason: {$reason}; specified: {$specified}; type: {$consideredType}; value: {$consideredValue}\n";
        }
    }
};
