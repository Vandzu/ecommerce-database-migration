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

        echo "Migrando cache_locks...\n";
        $locks = $pgsql->table('cache_locks')->get();
        foreach ($locks as $lock) {
            $db->selectCollection('cache_locks')->insertOne([
                '_id' => new ObjectId(),
                'key' => $lock->key,
                'owner' => $lock->owner,
                'expiration' => (int) $lock->expiration,
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('cache_locks')->drop();
        } catch (\Throwable $e) {
            // ignore if collection does not exist
        }
    }
};
