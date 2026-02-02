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

        echo "Migrando job_batches...\n";
        $batches = $pgsql->table('job_batches')->get();
        foreach ($batches as $batch) {
            $db->selectCollection('job_batches')->insertOne([
                '_id' => new ObjectId(),
                'name' => $batch->name,
                'totalJobs' => (int) $batch->total_jobs,
                'pendingJobs' => (int) $batch->pending_jobs,
                'failedJobs' => (int) $batch->failed_jobs,
                'failedJobIds' => $batch->failed_job_ids,
                'options' => $batch->options,
                'cancelledAt' => $this->toMongoDate($batch->cancelled_at),
                'createdAt' => $this->toMongoDate($batch->created_at),
                'finishedAt' => $this->toMongoDate($batch->finished_at),
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('job_batches')->drop();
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
