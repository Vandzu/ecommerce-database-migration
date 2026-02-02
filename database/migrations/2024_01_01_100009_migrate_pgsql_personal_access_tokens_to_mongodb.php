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

        echo "Migrando personal_access_tokens...\n";
        $pats = $pgsql->table('personal_access_tokens')->get();
        try {
            foreach ($pats as $pat) {
                $db->selectCollection('personal_access_tokens')->insertOne([
                    '_id' => new ObjectId(),
                    'tokenableType' => (string) $pat->tokenable_type,
                    'tokenableId' => new ObjectId(str_pad(dechex($pat->tokenable_id), 24, '0', STR_PAD_LEFT)),
                    'name' => (string) $pat->name,
                    'token' => (string) $pat->token,
                    'abilities' => $pat->abilities,
                    'lastUsedAt' => $this->toMongoDate($pat->last_used_at),
                    'expiresAt' => $this->toMongoDate($pat->expires_at),
                    'createdAt' => $this->toMongoDate($pat->created_at),
                    'updatedAt' => $this->toMongoDate($pat->updated_at),
                ]);
            }
        } catch (\Exception $e) {
            echo "\n[MongoDB BulkWriteException] " . $e->getMessage() . "\n";
            $result = $e->getWriteResult();
            foreach ($result->getWriteErrors() as $writeError) {
                $code = $writeError->getCode();
                $msg = $writeError->getMessage();
                echo " - WriteError code {$code}: {$msg}\n";
                $info = $writeError->getInfo();
                echo "   Error info:\n";
                echo "   " . json_encode($info, JSON_PRETTY_PRINT) . "\n";
                if (is_array($info) && isset($info['errInfo'])) {
                    $errInfo = $info['errInfo'];
                    if (isset($errInfo['details'])) {
                        echo "   Schema validation details (failing fields):\n";
                        $this->printSchemaValidationDetails($errInfo['details']);
                    } else {
                        echo "   errInfo: " . json_encode($errInfo) . "\n";
                    }
                } elseif (is_array($info)) {
                    echo "   info: " . json_encode($info) . "\n";
                }
            }
            // Re-throw to stop the migration so it's visible and can be fixed
            throw $e;
        } catch (MongoWriteException $e) {
            echo "\n[MongoDB WriteException] " . $e->getMessage() . "\n";
            $prev = $e->getPrevious();
            if ($prev instanceof MongoBulkWriteException) {
                // Delegate to BulkWriteException handler info if wrapped
                throw $prev;
            }
            throw $e;
        } catch (\Throwable $e) {
            echo "\n[Unhandled Exception] " . $e->getMessage() . "\n";
            throw $e;
        }
    }

    public function down(): void
    {
        $mongo = DB::connection('mongodb');
        $db = $mongo->getMongoDB();
        try {
            $db->selectCollection('personal_access_tokens')->drop();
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

    /**
     * Print MongoDB $jsonSchema validation error details to identify failing fields/paths.
     * Compatible with MongoDB server's DocumentValidationFailure (code 121) structure.
     */
    private function printSchemaValidationDetails(array $details, string $path = '$'): void
    {
        // Top-level container usually under 'schemaRulesNotSatisfied'
        if (isset($details['schemaRulesNotSatisfied']) && is_array($details['schemaRulesNotSatisfied'])) {
            foreach ($details['schemaRulesNotSatisfied'] as $rule) {
                $this->printSchemaValidationDetails($rule, $path);
            }
            return;
        }

        // Properties in objects that didn't satisfy constraints
        if (isset($details['propertiesNotSatisfied']) && is_array($details['propertiesNotSatisfied'])) {
            foreach ($details['propertiesNotSatisfied'] as $prop) {
                $propName = $prop['propertyName'] ?? '?';
                $propPath = $path . '.' . $propName;
                echo "   - field: {$propPath}\n";
                if (isset($prop['details']) && is_array($prop['details'])) {
                    foreach ($prop['details'] as $d) {
                        $this->printSchemaValidationDetails($d, $propPath);
                    }
                }
            }
            // no return, rules may continue below as leafs
        }

        // Items in arrays that didn't satisfy constraints
        if (isset($details['itemsNotSatisfied']) && is_array($details['itemsNotSatisfied'])) {
            foreach ($details['itemsNotSatisfied'] as $item) {
                $idx = $item['itemIndex'] ?? '?';
                $itemPath = $path . '[' . $idx . ']';
                echo "   - item: {$itemPath}\n";
                if (isset($item['details']) && is_array($item['details'])) {
                    foreach ($item['details'] as $d) {
                        $this->printSchemaValidationDetails($d, $itemPath);
                    }
                }
            }
        }

        // Leaf rule information (operator, reason, expected vs received)
        if (isset($details['operatorName'])) {
            $op = $details['operatorName'];
            $reason = $details['reason'] ?? '';
            $specified = isset($details['specifiedAs']) ? json_encode($details['specifiedAs']) : '';
            $consideredType = $details['consideredType'] ?? '';
            $consideredValue = array_key_exists('consideredValue', $details) ? json_encode($details['consideredValue']) : '';
            echo "     rule: {$op}; reason: {$reason}; specified: {$specified}; type: {$consideredType}; value: {$consideredValue}\n";
        }
    }
};
