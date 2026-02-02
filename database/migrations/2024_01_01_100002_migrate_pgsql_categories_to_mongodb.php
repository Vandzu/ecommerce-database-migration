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

        echo "Migrando categories...\n";
        $categories = $pgsql->table('categories')->get();
        foreach ($categories as $category) {
            $hexId = str_pad(dechex($category->id), 24, '0', STR_PAD_LEFT);
            $mongoId = new ObjectId($hexId);
            $db->selectCollection('categories')->insertOne([
                '_id' => $mongoId,
                'name' => $category->name,
                'description' => $category->description,
                'icon' => $category->icon,
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('categories')->drop();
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
