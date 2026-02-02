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

        echo "Migrando sessions...\n";
        $sessions = $pgsql->table('sessions')->get();

        foreach ($sessions as $session) {
            $db->selectCollection('sessions')->insertOne([
                '_id' => new ObjectId(),
                'userId' => $session->user_id ? new ObjectId(str_pad(dechex($session->user_id), 24, '0', STR_PAD_LEFT)) : null,
                'ipAddress' => $session->ip_address,
                'userAgent' => $session->user_agent,
                'payload' => $session->payload,
                'lastActivity' => $this->toMongoDate($session->last_activity),
            ]);
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('sessions')->drop();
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
