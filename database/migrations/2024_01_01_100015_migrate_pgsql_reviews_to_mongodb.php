<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use MongoDB\BSON\UTCDateTime;
use MongoDB\BSON\ObjectId;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $pgsql = DB::connection('pgsql');
        $mongo = DB::connection('mongodb');

        echo "Migrando reviews de PostgreSQL a MongoDB...\n";
        $reviews = $pgsql->table('reviews')
            ->join('order_items', 'reviews.order_item_id', '=', 'order_items.id')
            ->get();

        foreach ($reviews as $review) {
            $mongo->table('reviews')->insert([
                'id' => new ObjectId(str_pad(dechex($review->id), 24, '0', STR_PAD_LEFT)),
                'productId' => new ObjectId(str_pad(dechex($review->product_id), 24, '0', STR_PAD_LEFT)),
                'orderId' => new ObjectId(str_pad(dechex($review->order_id), 24, '0', STR_PAD_LEFT)),
                'rating' => $review->rating,
                'comment' => $review->comment,
                'createdAt' => $this->toMongoDate($review->created_at),
                'updatedAt' => $this->toMongoDate($review->updated_at),
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        echo "Eliminando reviews de MongoDB...\n";
        $mongo->table('reviews')->delete();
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
