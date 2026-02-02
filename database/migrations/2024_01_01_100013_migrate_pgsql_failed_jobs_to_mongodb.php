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

        echo "Migrando failed_jobs...\n";
        $failedJobs = $pgsql->table('failed_jobs')->get();
        foreach ($failedJobs as $fj) {
            $db->selectCollection('failed_jobs')->insertOne([
                '_id' => new ObjectId(),
                'uuid' => $fj->uuid,
                'connection' => $fj->connection,
                'queue' => $fj->queue,
                'payload' => $fj->payload,
                'exception' => $fj->exception,
                'failedAt' => $this->toMongoDate($fj->failed_at),
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('failed_jobs')->drop();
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
