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

        echo "Migrando cache...\n";
        $caches = $pgsql->table('cache')->get();
        foreach ($caches as $cache) {
            $db->selectCollection('cache')->insertOne([
                '_id' => new ObjectId(),
                'key' => $cache->key,
                'value' => $cache->value,
                'expiration' => (int) $cache->expiration,
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('cache')->drop();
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
