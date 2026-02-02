<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use MongoDB\BSON\UTCDateTime;
use MongoDB\BSON\ObjectId;

return new class extends Migration
{
    public $connection = 'mongodb';

    public function up(): void
    {
        $pgsql = DB::connection('pgsql');
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();

        echo "Migrando products...\n";
        $products = $pgsql->table('products')->get();
        foreach ($products as $product) {
            $hexId = str_pad(dechex($product->id), 24, '0', STR_PAD_LEFT);
            $mongoId = new ObjectId($hexId);
            $images = $pgsql->table('product_images')
                ->where('product_id', $product->id)
                ->get()
                ->map(function ($img) {
                    return [
                        '_id' => new ObjectId(),
                        'url' => $img->image_url,
                        'createdAt' => $this->toMongoDate($img->created_at),
                        'updatedAt' => $this->toMongoDate($img->updated_at),
                    ];
                })->toArray();
            $db->selectCollection('products')->insertOne([
                '_id' => $mongoId,
                'name' => $product->name,
                'description' => $product->description,
                'price' => (float) $product->price,
                'stock' => (int) $product->stock,
                'categoryId' => new ObjectId(str_pad(dechex($product->category_id), 24, '0', STR_PAD_LEFT)),
                'brandId' => new ObjectId(str_pad(dechex($product->brand_id), 24, '0', STR_PAD_LEFT)),
                'active' => (bool) $product->active,
                'createdAt' => $this->toMongoDate($product->created_at),
                'updatedAt' => $this->toMongoDate($product->updated_at),
                'images' => $images,
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('products')->drop();
        } catch (\Throwable $e) {
            // ignore if collection does not exist
        }
    }

    private function toMongoDate($timestamp): ?UTCDateTime
    {
        if (!$timestamp) {
            return null;
        }
        if (is_string($timestamp)) {
            $timestamp = strtotime($timestamp);
        }
        return new UTCDateTime($timestamp * 1000);
    }
};
