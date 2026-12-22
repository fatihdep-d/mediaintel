<?php

// Called only by the server after an authenticated, confirmed restore.
function restoreEditorialData($db, string $snapshot): void
{
    $db->statement('ATTACH DATABASE ? AS source', [$snapshot]);
    if ((array_values((array) $db->selectOne('PRAGMA source.integrity_check'))[0] ?? '') !== 'ok') {
        throw new RuntimeException('Invalid database');
    }
    $db->transaction(function () use ($db) {
        foreach (['config', 'channels', 'sequence'] as $kind) {
            if (! $db->selectOne('SELECT 1 FROM source.items WHERE kind=? AND id=1', [$kind])) {
                throw new RuntimeException('Missing data');
            }
        }
        // Preserve current identities, rights, login protection and audit trail.
        $kinds = "'stories','live','channels','config','comments','reports','library','alerts'";
        $db->statement("DELETE FROM main.items WHERE kind IN ($kinds)");
        $db->statement("INSERT INTO main.items SELECT * FROM source.items WHERE kind IN ($kinds)");
        $db->statement("UPDATE main.items SET payload=json_set(payload,'$.version',json_extract(payload,'$.version') + ?) WHERE kind='stories'", [time()]);
        // An old assignment must not restore access that has since been revoked.
        $db->statement("UPDATE main.items SET payload=json_set(payload,'$.assignee',0,'$.due',NULL,'$.status',CASE WHEN json_extract(payload,'$.status')='Ditugaskan' THEN 'Baru' ELSE json_extract(payload,'$.status') END)
            WHERE kind='reports' AND json_extract(payload,'$.assignee')>0 AND json_extract(payload,'$.assignee') NOT IN
            (SELECT id FROM main.items WHERE kind='staff' AND json_extract(payload,'$.active')=1 AND coalesce(json_extract(payload,'$.rights.assign'),1)=1)");
        foreach (['traffic', 'visitors'] as $table) {
            $db->statement("DELETE FROM main.$table");
            if ($db->selectOne("SELECT 1 FROM source.sqlite_master WHERE name=? AND type='table'", [$table])) {
                $db->statement("INSERT INTO main.$table SELECT * FROM source.$table");
            }
        }
        $db->statement("UPDATE main.items SET payload=json_array(max(json_extract(payload,'$[0]'),(SELECT json_extract(payload,'$[0]') FROM source.items WHERE kind='sequence'))) WHERE kind='sequence'");
        $db->table('sessions')->delete();
    });
    $db->statement('DETACH DATABASE source');
}
