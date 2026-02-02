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

        echo "Migrando brands...\n";
        $brands = $pgsql->table('brands')->get();
        foreach ($brands as $brand) {
            $hexId = str_pad(dechex($brand->id), 24, '0', STR_PAD_LEFT);
            $mongoId = new ObjectId($hexId);
            $db->selectCollection('brands')->insertOne([
                '_id' => $mongoId,
                'name' => $brand->name,
                'description' => $brand->description,
                'createdAt' => $this->toMongoDate($brand->created_at),
                'updatedAt' => $this->toMongoDate($brand->updated_at),
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('brands')->drop();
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
