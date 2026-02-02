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

        echo "Migrando jobs...\n";
        $jobs = $pgsql->table('jobs')->get();
        foreach ($jobs as $job) {
            $db->selectCollection('jobs')->insertOne([
                '_id' => new ObjectId(),
                'queue' => $job->queue,
                'payload' => $job->payload,
                'attempts' => (int) $job->attempts,
                'reservedAt' => $this->toMongoDate($job->reserved_at),
                'availableAt' => $this->toMongoDate($job->available_at),
                'createdAt' => $this->toMongoDate($job->created_at),
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('jobs')->drop();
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
